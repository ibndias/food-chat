import { describe, it, expect } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

const baseDeps = { apiKey: "test", model: "test-model" };

describe("POST /api/analyze", () => {
  it("returns normalized facts + items + opening", async () => {
    const analyzeFn = async () =>
      '```json\n{"items":["salmon","rice"],"opening":"Grilled salmon with rice.","facts":{"calories":320,"protein":{"amount":"30g","dv":null}}}\n```';
    const app = createApp({ ...baseDeps, analyzeFn, streamFn: async () => "" });
    const res = await request(app).post("/api/analyze").send({ imageDataUrl: "data:image/jpeg;base64,AAAA" });
    expect(res.status).toBe(200);
    expect(res.body.items).toEqual(["salmon", "rice"]);
    expect(res.body.opening).toContain("salmon");
    expect(res.body.facts.calories).toBe(320);
    expect(res.body.facts.sodium).toBeNull();
  });

  it("400 when imageDataUrl missing", async () => {
    const app = createApp({ ...baseDeps, analyzeFn: async () => "", streamFn: async () => "" });
    const res = await request(app).post("/api/analyze").send({});
    expect(res.status).toBe(400);
  });

  it("502 when model output has no JSON", async () => {
    const analyzeFn = async () => "sorry, no idea";
    const app = createApp({ ...baseDeps, analyzeFn, streamFn: async () => "" });
    const res = await request(app).post("/api/analyze").send({ imageDataUrl: "x" });
    expect(res.status).toBe(502);
  });
});

describe("POST /api/chat", () => {
  it("streams tokens then a suggestions event then done (direct answer)", async () => {
    const streamFn = async ({ onToken }) => {
      onToken("Salmon ");
      onToken("is great.");
      return {
        text: 'Salmon is great.\n<<<SUGGESTIONS>>>\n["A?","B?","C?"]',
        toolCalls: [],
      };
    };
    const app = createApp({ ...baseDeps, analyzeFn: async () => "", streamFn });
    const res = await request(app).post("/api/chat").send({ context: "ctx", messages: [{ role: "user", content: "hi" }] });
    expect(res.status).toBe(200);
    expect(res.text).toContain('"type":"token","value":"Salmon "');
    expect(res.text).toContain('"type":"suggestions","value":["A?","B?","C?"]');
    expect(res.text).toContain('"type":"done"');
  });

  it("resolves a view_meal_photo tool call by injecting the image, then streams the answer", async () => {
    const calls = [];
    const streamFn = async ({ messages, tools, onToken }) => {
      calls.push({ messages, tools });
      if (tools) {
        // Round 1: model asks to see the photo (no content tokens).
        return {
          text: "",
          toolCalls: [{ id: "c1", type: "function", function: { name: "view_meal_photo", arguments: "{}" } }],
        };
      }
      // Round 2: model has the image and answers.
      onToken("Looks like a big portion.");
      return { text: 'Looks like a big portion.\n<<<SUGGESTIONS>>>\n["X?","Y?","Z?"]', toolCalls: [] };
    };
    const app = createApp({ ...baseDeps, analyzeFn: async () => "", streamFn });
    const res = await request(app)
      .post("/api/chat")
      .send({
        context: "ctx",
        messages: [{ role: "user", content: "how big is this?" }],
        imageDataUrl: "data:image/jpeg;base64,AAAA",
      });
    expect(res.status).toBe(200);
    // Two rounds happened.
    expect(calls).toHaveLength(2);
    // Round 1 was offered the tools; round 2 was not.
    expect(calls[0].tools).toBeTruthy();
    expect(calls[1].tools).toBeFalsy();
    // Round 2 messages include a tool result and the injected image.
    const r2 = calls[1].messages;
    expect(r2.some((m) => m.role === "tool")).toBe(true);
    const imgMsg = r2.find((m) => Array.isArray(m.content) && m.content.some((p) => p.type === "image_url"));
    expect(imgMsg.content.find((p) => p.type === "image_url").image_url.url).toBe("data:image/jpeg;base64,AAAA");
    // The streamed answer + suggestions reached the client.
    expect(res.text).toContain('"type":"token","value":"Looks like a big portion."');
    expect(res.text).toContain('"type":"suggestions","value":["X?","Y?","Z?"]');
    expect(res.text).toContain('"type":"done"');
  });

  it("emits an error event when stream throws before any token", async () => {
    const streamFn = async () => { throw new Error("boom"); };
    const app = createApp({ ...baseDeps, analyzeFn: async () => "", streamFn });
    const res = await request(app).post("/api/chat").send({ context: "ctx", messages: [{ role: "user", content: "hi" }] });
    expect(res.text).toContain('"type":"error"');
    expect(res.text).toContain("boom");
  });

  it("400 when messages not an array", async () => {
    const app = createApp({ ...baseDeps, analyzeFn: async () => "", streamFn: async () => ({ text: "", toolCalls: [] }) });
    const res = await request(app).post("/api/chat").send({ context: "ctx" });
    expect(res.status).toBe(400);
  });
});
