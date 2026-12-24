import { describe, expect, test } from "vitest";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { optimizePreviewImage, MAX_STORED_PREVIEW_BYTES } from "./preview-image-optimize";

describe("optimizePreviewImage", () => {
  test("turns a large source into a bounded static card preview", async () => {
    const source = await sharp({ create: {
      width: 2000, height: 1200, channels: 3, background: "#407baa",
    } }).png().toBuffer();
    const result = await optimizePreviewImage(new Uint8Array(source));
    const metadata = await sharp(result.bytes).metadata();
    expect(result.mimeType).toBe("image/webp");
    expect(result.bytes.byteLength).toBeLessThanOrEqual(MAX_STORED_PREVIEW_BYTES);
    expect(metadata.width).toBeLessThanOrEqual(1200);
    expect(metadata.height).toBeLessThanOrEqual(1200);
  });

  test.each(["jpeg", "png", "gif", "webp", "avif"] as const)("accepts %s", async (format) => {
    const source = await sharp({ create: { width: 64, height: 48, channels: 3, background: "#407baa" } }).toFormat(format).toBuffer();
    const result = await optimizePreviewImage(new Uint8Array(source));
    expect(await sharp(result.bytes).metadata()).toMatchObject({ format: "webp", width: 64, height: 48 });
  });

  test.each([
    ["SVG", '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>'],
    ["SVG behind a GIF signature", 'GIF89a<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>'],
    ["HTML", "<html>Login required</html>"],
  ])("refuses %s", async (_name, body) => {
    await expect(optimizePreviewImage(new Uint8Array(Buffer.from(body)))).rejects.toThrow("Could not process image");
  });

  test("refuses TIFF, which sharp could decode", async () => {
    const tiff = await sharp({ create: { width: 10, height: 10, channels: 3, background: "#407baa" } }).tiff().toBuffer();
    await expect(optimizePreviewImage(new Uint8Array(tiff))).rejects.toThrow("Could not process image");
  });

  test("accepts a 24 megapixel photo", { timeout: 20_000 }, async () => {
    const source = await sharp({ create: { width: 6000, height: 4000, channels: 3, background: "#407baa" } }).jpeg().toBuffer();
    const result = await optimizePreviewImage(new Uint8Array(source));
    expect(await sharp(result.bytes).metadata()).toMatchObject({ format: "webp", width: 1200, height: 800 });
  });

  test("reports more than 40 megapixels as too large", async () => {
    const source = await sharp({ create: { width: 8001, height: 5000, channels: 3, background: "#407baa" } }).png().toBuffer();
    await expect(optimizePreviewImage(new Uint8Array(source))).rejects.toThrow("Image too large");
  });

  test("keeps an image that compresses badly within 512 KB", { timeout: 20_000 }, async () => {
    const noise = await sharp(randomBytes(1300 * 1300 * 3), { raw: { width: 1300, height: 1300, channels: 3 } }).jpeg({ quality: 90 }).toBuffer();
    const result = await optimizePreviewImage(new Uint8Array(noise));
    expect(result.bytes.byteLength).toBeLessThanOrEqual(MAX_STORED_PREVIEW_BYTES);
    expect((await sharp(result.bytes).metadata()).format).toBe("webp");
  });
});
