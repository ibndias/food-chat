import { describe, it, expect } from "vitest";
import { parseSseChunk } from "../src/api.js";

describe("parseSseChunk", () => {
  it("extracts complete data events and keeps the remainder", () => {
    const buf =
      'data: {"type":"token","value":"Hi"}\n\n' +
      'data: {"type":"suggestions","value":["a"]}\n\n' +
      'data: {"type":"do';
    const { events, rest } = parseSseChunk(buf);
    expect(events).toHaveLength(2);
    expect(events[0]).toEqual({ type: "token", value: "Hi" });
    expect(events[1]).toEqual({ type: "suggestions", value: ["a"] });
    expect(rest).toBe('data: {"type":"do');
  });

  it("returns no events when buffer has no complete frame", () => {
    const { events, rest } = parseSseChunk('data: {"type":"to');
    expect(events).toEqual([]);
    expect(rest).toBe('data: {"type":"to');
  });
});
