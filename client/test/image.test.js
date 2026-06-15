import { describe, it, expect, vi } from "vitest";
import { compressImage } from "../src/image.js";

// jsdom lacks canvas.toDataURL with real encoding; stub the pieces.
describe("compressImage", () => {
  it("resolves a jpeg data url and caps the longest edge", async () => {
    const drawn = {};
    vi.stubGlobal("Image", class {
      set src(_v) { this.width = 2048; this.height = 1024; setTimeout(() => this.onload(), 0); }
    });
    const ctx = { drawImage: (img, x, y, w, h) => { drawn.w = w; drawn.h = h; } };
    vi.spyOn(document, "createElement").mockImplementation((tag) => {
      if (tag === "canvas") {
        return { width: 0, height: 0, getContext: () => ctx, toDataURL: () => "data:image/jpeg;base64,ZZZ" };
      }
      return {};
    });
    vi.stubGlobal("URL", { createObjectURL: () => "blob:x", revokeObjectURL: () => {} });

    const url = await compressImage(new Blob(["x"]), 1024, 0.8);
    expect(url.startsWith("data:image/jpeg")).toBe(true);
    expect(Math.max(drawn.w, drawn.h)).toBe(1024); // 2048 -> 1024
    expect(drawn.h).toBe(512);
  });
});
