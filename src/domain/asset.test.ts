import { describe, expect, test } from "vitest";
import {
  assetToBlob,
  buildAsset,
  hashAssetBytes,
  sameContentHashMultiset,
} from "./asset";

describe("hashAssetBytes", () => {
  test("same bytes produce the same hash", async () => {
    const bytes = new Uint8Array([1, 2, 3, 4]);
    expect(await hashAssetBytes(bytes)).toBe(await hashAssetBytes(bytes));
  });

  test("different bytes produce different hashes", async () => {
    expect(await hashAssetBytes(new Uint8Array([1]))).not.toBe(
      await hashAssetBytes(new Uint8Array([2])),
    );
  });
});

describe("sameContentHashMultiset", () => {
  test("ignores order and rejects different counts", () => {
    expect(sameContentHashMultiset(["a", "b"], ["b", "a"])).toBe(true);
    expect(sameContentHashMultiset(["a", "a"], ["a"])).toBe(false);
    expect(sameContentHashMultiset(["a"], [""])).toBe(false);
  });
});

describe("assetToBlob", () => {
  const typeOf = (mimeType: string, bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47])) => assetToBlob(buildAsset({ mimeType, bytes })).type;

  test("keeps the image types that saving accepts", () => {
    for (const mimeType of ["image/jpeg", "image/png", "image/gif", "image/webp", "image/avif"]) expect(typeOf(mimeType)).toBe(mimeType);
  });

  test("gives any other stored type, or markup named as an image, as plain bytes", () => {
    const svg = new TextEncoder().encode("  <svg xmlns='http://www.w3.org/2000/svg'/>");
    for (const mimeType of ["image/svg+xml", "text/html", "application/xhtml+xml", "image/svg+xml;charset=utf-8"]) {
      expect(typeOf(mimeType)).toBe("application/octet-stream");
    }
    expect(typeOf("image/png", svg)).toBe("application/octet-stream");
  });
});
