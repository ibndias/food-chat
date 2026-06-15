import { describe, it, expect } from "vitest";
import { normalizeFacts, splitSuggestions } from "../src/parse.js";

describe("normalizeFacts", () => {
  it("fills missing keys with null and keeps provided values", () => {
    const out = normalizeFacts({ calories: 320, totalFat: { amount: "12g", dv: 15 } });
    expect(out.calories).toBe(320);
    expect(out.totalFat).toEqual({ amount: "12g", dv: 15 });
    expect(out.servingSize).toBeNull();
    expect(out.protein).toBeNull();
    expect(out.addedSugars).toBeNull();
    expect(out.potassium).toBeNull();
  });

  it("returns an all-null shape for empty input", () => {
    const out = normalizeFacts({});
    expect(out.calories).toBeNull();
    expect(Object.keys(out)).toContain("vitaminD");
  });
});

describe("splitSuggestions", () => {
  it("splits prose from a JSON suggestions array", () => {
    const text = 'This salmon is a great protein source.\n<<<SUGGESTIONS>>>\n["Is it good post-workout?","How much omega-3?","Lower-calorie swap?"]';
    const { reply, suggestions } = splitSuggestions(text);
    expect(reply).toBe("This salmon is a great protein source.");
    expect(suggestions).toHaveLength(3);
    expect(suggestions[0]).toBe("Is it good post-workout?");
  });

  it("returns empty suggestions when delimiter missing", () => {
    const { reply, suggestions } = splitSuggestions("Just a plain reply.");
    expect(reply).toBe("Just a plain reply.");
    expect(suggestions).toEqual([]);
  });

  it("returns empty suggestions when JSON malformed", () => {
    const { reply, suggestions } = splitSuggestions("Reply.\n<<<SUGGESTIONS>>>\nnot json");
    expect(reply).toBe("Reply.");
    expect(suggestions).toEqual([]);
  });
});
