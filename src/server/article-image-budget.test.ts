import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { expect, test, vi } from "vitest";
import { MAX_ARTICLE_IMAGES_BYTES } from "@/domain/article";
import { captureArticleImages } from "./article-image";

// The real budget is 8 MB, which takes seconds of encoding to fill. A small one makes the same rule quick to reach.
vi.mock("@/domain/article", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/domain/article")>(),
  MAX_ARTICLE_IMAGES_BYTES: 20_000,
}));

test("an article's images stop at the total budget, and the ones that fit are kept", async () => {
  const noisy = await sharp(randomBytes(100 * 100 * 3), { raw: { width: 100, height: 100, channels: 3 } }).png().toBuffer();
  const fetchImpl = vi.fn(async () => new Response(new Uint8Array(noisy), { headers: { "content-type": "image/png" } }));
  const content = Array.from({ length: 6 }, (_, index) => ({ tag: "img" as const, children: [], src: `https://example.com/noise-${index}.png`, alt: "Noise" }));
  const result = await captureArticleImages(content, { fetchImpl, signal: new AbortController().signal, deadline: Date.now() + 15_000 });
  const sizes = result.map((image) => Buffer.from(image.dataBase64, "base64").byteLength);
  // More than one image, so the total is what stopped it and not the size of a single one.
  expect(sizes.length).toBeGreaterThan(1);
  expect(sizes.length).toBeLessThan(6);
  expect(sizes.reduce((total, size) => total + size, 0)).toBeLessThanOrEqual(MAX_ARTICLE_IMAGES_BYTES);
});
