import express from "express";
import { buildAnalyzeMessages, buildChatMessages } from "./prompts.js";
import { normalizeFacts, splitSuggestions } from "./parse.js";
import { CHAT_TOOLS, VIEW_PHOTO } from "./tools.js";

function extractJson(text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("no JSON object in model output");
  return JSON.parse(candidate.slice(start, end + 1));
}

export function createApp({ analyzeFn, streamFn, apiKey, model }) {
  const app = express();
  app.use(express.json({ limit: "12mb" }));

  app.post("/api/analyze", async (req, res) => {
    const { imageDataUrl } = req.body ?? {};
    if (!imageDataUrl || typeof imageDataUrl !== "string") {
      return res.status(400).json({ error: "imageDataUrl required" });
    }
    try {
      const raw = await analyzeFn({
        apiKey,
        model,
        messages: buildAnalyzeMessages(imageDataUrl),
      });
      const parsed = extractJson(raw);
      res.json({
        items: Array.isArray(parsed.items) ? parsed.items : [],
        opening: typeof parsed.opening === "string" ? parsed.opening : "",
        facts: normalizeFacts(parsed.facts),
      });
    } catch (err) {
      res.status(502).json({ error: `Analysis failed: ${err.message}` });
    }
  });

  app.post("/api/chat", async (req, res) => {
    const { context, messages, imageDataUrl } = req.body ?? {};
    if (!Array.isArray(messages)) {
      return res.status(400).json({ error: "messages array required" });
    }
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    const send = (obj) => res.write(`data: ${JSON.stringify(obj)}\n\n`);
    let sentToken = false;
    const onToken = (value) => {
      sentToken = true;
      send({ type: "token", value });
    };
    try {
      const base = buildChatMessages(context ?? "", messages);

      // Round 1: let the model answer directly or ask to see the photo.
      const r1 = await streamFn({ apiKey, model, messages: base, tools: CHAT_TOOLS, onToken });
      let finalText = r1.text;

      // If it requested tools, satisfy them (inject the photo) and stream the answer.
      if (r1.toolCalls?.length) {
        const convo = [
          ...base,
          { role: "assistant", content: r1.text || null, tool_calls: r1.toolCalls },
        ];
        let wantsPhoto = false;
        for (const tc of r1.toolCalls) {
          const isPhoto = tc.function?.name === VIEW_PHOTO;
          wantsPhoto = wantsPhoto || isPhoto;
          convo.push({
            role: "tool",
            tool_call_id: tc.id,
            content: isPhoto
              ? imageDataUrl
                ? "The meal photo is shown below."
                : "No photo is available for this meal."
              : "Unknown tool.",
          });
        }
        if (wantsPhoto && imageDataUrl) {
          convo.push({
            role: "user",
            content: [
              { type: "text", text: "Here is the meal photo you asked to see." },
              { type: "image_url", image_url: { url: imageDataUrl } },
            ],
          });
        }
        const r2 = await streamFn({ apiKey, model, messages: convo, onToken });
        finalText = r2.text;
      }

      const { suggestions } = splitSuggestions(finalText);
      send({ type: "suggestions", value: suggestions });
      send({ type: "done" });
    } catch (err) {
      if (!sentToken) send({ type: "error", value: err.message });
      else send({ type: "done" });
    }
    res.end();
  });

  app.get("/api/health", (_req, res) => res.json({ ok: true }));
  return app;
}
