import express from "express";
import { buildAnalyzeMessages, buildChatMessages } from "./prompts.js";
import { normalizeFacts, splitSuggestions } from "./parse.js";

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
    const { context, messages } = req.body ?? {};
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
    try {
      const full = await streamFn({
        apiKey,
        model,
        messages: buildChatMessages(context ?? "", messages),
        onToken: (value) => {
          sentToken = true;
          send({ type: "token", value });
        },
      });
      const { suggestions } = splitSuggestions(full);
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
