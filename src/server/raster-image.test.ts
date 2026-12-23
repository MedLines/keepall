import sharp from "sharp";
import { expect, test } from "vitest";
import { isRasterImage } from "./raster-image";

const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>');

test("sharp itself cannot load SVG once this module is in use", async () => {
  await expect(sharp(svg).metadata()).rejects.toThrow();
});

test.each(["jpeg", "png", "gif", "webp", "avif"] as const)("recognises %s, also inside a larger buffer", async format => {
  const bytes = await sharp({ create: { width: 8, height: 8, channels: 3, background: "#407baa" } }).toFormat(format).toBuffer();
  const shifted = new Uint8Array(bytes.byteLength + 5);
  shifted.set(bytes, 5);
  expect(isRasterImage(bytes)).toBe(true);
  expect(isRasterImage(shifted.subarray(5))).toBe(true);
});

test("recognises nothing else", () => {
  for (const bytes of [svg, Buffer.from("II*\0"), Buffer.from("RIFF0000WAVE"), Buffer.from("0000ftypheic0000mif1"), Buffer.from([0x89, 0x50]), Buffer.alloc(0)]) {
    expect(isRasterImage(bytes)).toBe(false);
  }
});
