import { describe, expect, it } from "vitest";
import { chromaKeyToTransparent } from "./chromaKey.mjs";

// 2x2 RGBA image: top-left (the sampled background color) is near-white,
// three pixels are near-white (within threshold), one is a distinct
// foreground color (far outside threshold).
function rgbaBuffer(pixels) {
  return Buffer.from(pixels.flat());
}

describe("chromaKeyToTransparent", () => {
  it("zeroes alpha on pixels matching the top-left corner color", () => {
    const raw = rgbaBuffer([
      [250, 250, 250, 255], // background (sampled)
      [245, 248, 252, 255], // close to background -> transparent
      [10, 10, 10, 255], // foreground -> stays opaque
      [252, 249, 251, 255], // close to background -> transparent
    ]);

    const result = chromaKeyToTransparent(raw, { width: 2, height: 2, channels: 4 }, 32);

    expect(result[3]).toBe(0); // pixel 0 (the background sample itself)
    expect(result[7]).toBe(0); // pixel 1
    expect(result[11]).toBe(255); // pixel 2 (foreground)
    expect(result[15]).toBe(0); // pixel 3
  });

  it("leaves RGB channels untouched, only alpha changes", () => {
    const raw = rgbaBuffer([
      [250, 250, 250, 255],
      [250, 250, 250, 255],
    ]);

    const result = chromaKeyToTransparent(raw, { width: 2, height: 1, channels: 4 }, 32);

    expect([result[4], result[5], result[6]]).toEqual([250, 250, 250]);
  });

  it("keeps a pixel opaque when it is just outside the threshold", () => {
    const raw = rgbaBuffer([
      [0, 0, 0, 255],
      [40, 0, 0, 255], // distance 40 > threshold 32
    ]);

    const result = chromaKeyToTransparent(raw, { width: 2, height: 1, channels: 4 }, 32);

    expect(result[7]).toBe(255);
  });

  it("makes a pixel transparent when just inside the threshold", () => {
    const raw = rgbaBuffer([
      [0, 0, 0, 255],
      [30, 0, 0, 255], // distance 30 <= threshold 32
    ]);

    const result = chromaKeyToTransparent(raw, { width: 2, height: 1, channels: 4 }, 32);

    expect(result[7]).toBe(0);
  });

  it("throws when the buffer is not 4-channel RGBA", () => {
    expect(() =>
      chromaKeyToTransparent(Buffer.from([1, 2, 3]), { width: 1, height: 1, channels: 3 }, 32),
    ).toThrow(/RGBA/);
  });
});
