import { useState, useRef } from "react";
import PhotoUpload from "./components/PhotoUpload.jsx";
import NutritionLabel from "./components/NutritionLabel.jsx";
import ChatPanel from "./components/ChatPanel.jsx";
import Composer from "./components/Composer.jsx";
import { compressImage } from "./image.js";
import { analyze, chat } from "./api.js";

const DELIM = "<<<SUGGESTIONS>>>";

// Hide a trailing fragment that is the start of the delimiter (e.g. "<", "<<<SUG").
function stripPartialDelim(s) {
  for (let i = Math.max(0, s.length - DELIM.length); i < s.length; i++) {
    if (s[i] === "<" && DELIM.startsWith(s.slice(i))) return s.slice(0, i);
  }
  return s;
}

const FACT_LABELS = {
  servingSize: "Serving size",
  calories: "Calories",
  totalFat: "Total fat",
  saturatedFat: "Saturated fat",
  transFat: "Trans fat",
  cholesterol: "Cholesterol",
  sodium: "Sodium",
  totalCarbohydrate: "Total carbohydrate",
  dietaryFiber: "Dietary fiber",
  totalSugars: "Total sugars",
  addedSugars: "Added sugars",
  protein: "Protein",
  vitaminD: "Vitamin D",
  calcium: "Calcium",
  iron: "Iron",
  potassium: "Potassium",
};

function buildContext({ items, opening, facts }) {
  const lines = [];
  if (items?.length) lines.push(`Items: ${items.join(", ")}.`);
  if (opening) lines.push(`Description: ${opening}`);
  if (facts) {
    const rows = [];
    for (const [key, label] of Object.entries(FACT_LABELS)) {
      const v = facts[key];
      if (v == null) continue;
      if (key === "servingSize") rows.push(`${label}: ${v}`);
      else if (key === "calories") rows.push(`${label}: ${v}`);
      else if (v.amount != null) {
        rows.push(`${label}: ${v.amount}${v.dv != null ? ` (${v.dv}% DV)` : ""}`);
      }
    }
    if (rows.length) lines.push(`Estimated Nutrition Facts:\n- ${rows.join("\n- ")}`);
  }
  return lines.join("\n");
}

export default function App() {
  const chatAbort = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [analysis, setAnalysis] = useState(null); // { items, opening, facts }
  const [messages, setMessages] = useState([]);
  const [streaming, setStreaming] = useState(null); // string while streaming, else null
  const [suggestions, setSuggestions] = useState([]);

  async function handlePick(file) {
    if (chatAbort.current) { chatAbort.current.abort(); chatAbort.current = null; }
    setStreaming(null);
    setError(null);
    setBusy(true);
    setAnalysis(null);
    setMessages([]);
    setSuggestions([]);
    try {
      const dataUrl = await compressImage(file);
      setPreviewUrl(dataUrl);
      const result = await analyze(dataUrl);
      setAnalysis(result);
      if (result.opening) setMessages([{ role: "assistant", content: result.opening }]);
      setSuggestions([
        "What's the healthiest part of this?",
        "How could I make it lighter?",
        "Is this a balanced meal?",
      ]);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function sendMessage(text) {
    if (!analysis) return;
    const history = [...messages, { role: "user", content: text }];
    setMessages(history);
    setSuggestions([]);
    setStreaming("");
    let acc = "";
    const controller = new AbortController();
    chatAbort.current = controller;
    try {
      await chat(
        { context: buildContext(analysis), messages: history, imageDataUrl: previewUrl },
        {
          onToken: (tok) => {
            acc += tok;
            const cut = acc.indexOf(DELIM);
            const visible = cut === -1 ? acc : acc.slice(0, cut);
            setStreaming(stripPartialDelim(visible));
          },
          onSuggestions: (s) => setSuggestions(s),
          signal: controller.signal,
        }
      );
      const cut = acc.indexOf(DELIM);
      const finalText = (cut === -1 ? acc : acc.slice(0, cut)).trim();
      setMessages([...history, { role: "assistant", content: finalText }]);
    } catch (e) {
      if (e.name !== "AbortError") {
        setMessages([...history, { role: "assistant", content: `⚠️ ${e.message}` }]);
      }
    } finally {
      chatAbort.current = null;
      setStreaming(null);
    }
  }

  const hasMeal = !!analysis;

  return (
    <div className="app">
      <div className="grain" aria-hidden="true" />

      <header className="masthead">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">🍅</span>
          <div className="brand-words">
            <span className="brand-name">Food&nbsp;Chat</span>
            <span className="brand-kicker">the test-kitchen companion</span>
          </div>
        </div>
        <span className="masthead-rule" aria-hidden="true" />
        <span className="masthead-tag">Snap · Read · Talk</span>
      </header>

      {!hasMeal && (
        <section className="hero">
          <p className="hero-eyebrow">A friendlier nutrition label</p>
          <h1 className="hero-title">
            Show me what's<br />on your <em>plate.</em>
          </h1>
          <p className="hero-lede">
            Upload a photo of your meal. I'll plate up an honest nutrition
            label and chat it through with you — bite by bite.
          </p>
          <PhotoUpload onPick={handlePick} busy={busy} previewUrl={previewUrl} />
          {error && <div className="error">{error}</div>}
          <ul className="hero-steps">
            <li><span>1</span> Take or upload a food photo</li>
            <li><span>2</span> Get an estimated Nutrition Facts label</li>
            <li><span>3</span> Ask anything about your meal</li>
          </ul>
        </section>
      )}

      {hasMeal && (
        <main className="workspace">
          <aside className="plate-col">
            <div className="plate-photo-wrap">
              {previewUrl && (
                <img className="plate-photo" src={previewUrl} alt="your meal" />
              )}
              {analysis.items?.length > 0 && (
                <div className="ident-tags">
                  {analysis.items.map((it, i) => (
                    <span key={i} className="ident-tag">{it}</span>
                  ))}
                </div>
              )}
            </div>

            {analysis.facts && <NutritionLabel facts={analysis.facts} />}

            <PhotoUpload onPick={handlePick} busy={busy} previewUrl={previewUrl} />
            {error && <div className="error">{error}</div>}
          </aside>

          <section className="chat-col">
            <div className="chat-head">
              <span className="chat-dot" aria-hidden="true" />
              <h2>Table talk</h2>
            </div>
            <ChatPanel
              messages={messages}
              streaming={streaming}
              suggestions={suggestions}
              onSuggestion={(s) => sendMessage(s)}
            />
            <Composer onSend={sendMessage} disabled={streaming != null} />
          </section>
        </main>
      )}

      <footer className="app-foot">
        Estimates only — a friendly guide, not a lab report or medical advice.
      </footer>
    </div>
  );
}
