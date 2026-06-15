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

function buildContext({ items, opening, facts }) {
  const lines = [];
  if (items?.length) lines.push(`Items: ${items.join(", ")}.`);
  if (opening) lines.push(`Description: ${opening}`);
  if (facts) {
    const parts = [];
    if (facts.calories != null) parts.push(`calories ${facts.calories}`);
    for (const k of ["protein", "totalFat", "totalCarbohydrate", "sodium"]) {
      if (facts[k]?.amount != null) parts.push(`${k} ${facts[k].amount}`);
    }
    if (parts.length) lines.push(`Estimated per serving: ${parts.join(", ")}.`);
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
        { context: buildContext(analysis), messages: history },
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

  return (
    <div className="app">
      <header className="app-header">
        <h1>Food Chat</h1>
        <p>Snap your meal. Get the facts. Talk it through.</p>
      </header>

      <PhotoUpload onPick={handlePick} busy={busy} previewUrl={previewUrl} />
      {error && <div className="error">{error}</div>}

      <div className="layout">
        {analysis?.facts && <NutritionLabel facts={analysis.facts} />}
        {analysis && (
          <div className="chat-col">
            <ChatPanel
              messages={messages}
              streaming={streaming}
              suggestions={suggestions}
              onSuggestion={(s) => sendMessage(s)}
            />
            <Composer onSend={sendMessage} disabled={streaming != null} />
          </div>
        )}
      </div>
    </div>
  );
}
