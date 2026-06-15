import { describe, it, expect } from "vitest";
import { buildAnalyzeMessages, buildChatMessages, ANALYZE_SYSTEM } from "../src/prompts.js";

describe("buildAnalyzeMessages", () => {
  it("includes a system message and the image as an image_url part", () => {
    const msgs = buildAnalyzeMessages("data:image/jpeg;base64,AAAA");
    expect(msgs[0].role).toBe("system");
    expect(msgs[0].content).toBe(ANALYZE_SYSTEM);
    const user = msgs[1];
    expect(user.role).toBe("user");
    const imagePart = user.content.find((p) => p.type === "image_url");
    expect(imagePart.image_url.url).toBe("data:image/jpeg;base64,AAAA");
  });
});

describe("buildChatMessages", () => {
  it("puts context in the system message and appends history", () => {
    const history = [
      { role: "assistant", content: "Looks like salmon." },
      { role: "user", content: "How much protein?" },
    ];
    const msgs = buildChatMessages("Items: salmon, rice. Calories: 320.", history);
    expect(msgs[0].role).toBe("system");
    expect(msgs[0].content).toContain("Items: salmon, rice");
    expect(msgs[0].content).toContain("<<<SUGGESTIONS>>>");
    expect(msgs[1]).toEqual(history[0]);
    expect(msgs[2]).toEqual(history[1]);
  });
});
