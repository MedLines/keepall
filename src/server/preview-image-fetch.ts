import { PreviewFetchError, PreviewUrlBlockedError, withPreviewResponse, type PreviewFetchOptions } from "./preview-fetch";

/** Modest local preview cap. Oversize is skipped, not stored. */
export const MAX_PREVIEW_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_ACCEPT = "image/avif,image/webp,image/png,image/jpeg,image/gif,*/*;q=0.8";

const ALLOWED_MIME_PREFIXES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/avif",
] as const;

export function isAllowedPreviewImageMime(contentType: string): boolean {
  const mime = contentType.split(";")[0]?.trim().toLowerCase() ?? "";
  return ALLOWED_MIME_PREFIXES.some(
    (allowed) => mime === allowed || mime.startsWith(`${allowed}+`),
  );
}

export type PreviewImagePayload = {
  bytes: Uint8Array;
  mimeType: string;
};

async function readImage(response: Response, maxBytes: number): Promise<PreviewImagePayload> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!isAllowedPreviewImageMime(contentType)) {
    await response.body?.cancel();
    throw new PreviewFetchError("Unsupported image type");
  }
  const mimeType = contentType.split(";")[0]?.trim().toLowerCase() || "application/octet-stream";
  if (Number(response.headers.get("content-length")) > maxBytes) {
    await response.body?.cancel();
    throw new PreviewFetchError("Image too large");
  }
  if (!response.body) throw new PreviewFetchError("Empty image body");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) throw new PreviewFetchError("Image too large");
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  if (length === 0) throw new PreviewFetchError("Empty image body");
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { bytes, mimeType };
}

export async function fetchPreviewImage(
  rawUrl: string,
  options?: PreviewFetchOptions & { maxBytes?: number },
): Promise<PreviewImagePayload> {
  const maxBytes = options?.maxBytes ?? MAX_PREVIEW_IMAGE_BYTES;
  return withPreviewResponse(rawUrl, IMAGE_ACCEPT, "Could not fetch image", options, (response) => readImage(response, maxBytes));
}

export { PreviewUrlBlockedError, PreviewFetchError };
