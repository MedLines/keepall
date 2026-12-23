import { PreviewFetchError } from "./preview-fetch";
import { encodeRasterAsWebp } from "./raster-image";

export const MAX_STORED_PREVIEW_BYTES = 512 * 1024;
/** A share image can be a full camera photo. */
const MAX_SOURCE_PIXELS = 40_000_000;
const ENCODE_TIMEOUT_MS = 8_000;
const ATTEMPTS = [{ size: 1200, quality: 80 }, { size: 1200, quality: 60 }, { size: 720, quality: 50 }];

/** Resize fetched OG art before sending it through the preview API. */
export async function optimizePreviewImage(input: Uint8Array): Promise<{
  bytes: Uint8Array;
  mimeType: "image/webp";
}> {
  let result: Buffer | null;
  try {
    result = await encodeRasterAsWebp(input, {
      attempts: ATTEMPTS,
      maxPixels: MAX_SOURCE_PIXELS,
      maxBytes: MAX_STORED_PREVIEW_BYTES,
      signal: AbortSignal.timeout(ENCODE_TIMEOUT_MS),
      deadline: Date.now() + ENCODE_TIMEOUT_MS,
    });
  } catch (error) {
    // Too many pixels is final, like too many bytes: the client must not fetch this image again on every visit.
    if (error instanceof Error && /pixel limit/i.test(error.message)) throw new PreviewFetchError("Image too large");
    throw new PreviewFetchError("Could not process image");
  }
  if (!result) throw new PreviewFetchError("Image too large");
  return { bytes: new Uint8Array(result), mimeType: "image/webp" };
}
