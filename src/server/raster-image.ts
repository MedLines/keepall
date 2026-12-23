import sharp from "sharp";

/** Decoded size limit for images other sites supply. */
export const MAX_RASTER_PIXELS = 16_000_000;

// Only raster formats are accepted below. libvips picks a loader from the bytes, so its SVG loader is also switched off.
sharp.block({ operation: ["VipsForeignLoadSvg"] });

/** JPEG, PNG, GIF, WebP or AVIF by their leading bytes. A Content-Type header is only what the other site claims. */
export function isRasterImage(bytes: Uint8Array): boolean {
  const head = Buffer.from(bytes.buffer, bytes.byteOffset, Math.min(bytes.byteLength, 64));
  if (head.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return true;
  if (head[0] === 255 && head[1] === 216 && head[2] === 255) return true;
  if (["GIF87a", "GIF89a"].includes(head.toString("latin1", 0, 6))) return true;
  if (head.toString("latin1", 0, 4) === "RIFF" && head.toString("latin1", 8, 12) === "WEBP") return true;
  return head.toString("latin1", 4, 8) === "ftyp" && /avif|avis/.test(head.toString("latin1", 8));
}

/** Settle with `pending`, or reject as soon as the signal aborts. */
export async function abortable<T>(pending: Promise<T>, signal: AbortSignal, onAbort?: () => void): Promise<T> {
  let abort: (() => void) | undefined;
  return Promise.race([pending, new Promise<never>((_, reject) => {
    abort = () => { onAbort?.(); reject(signal.reason); };
    if (signal.aborted) abort();
    else signal.addEventListener("abort", abort, { once: true });
  })]).finally(() => { if (abort) signal.removeEventListener("abort", abort); });
}

export type EncodeAttempt = { size: number; quality: number };

/**
 * Encode an untrusted raster as a still WebP, trying each attempt until one fits in `maxBytes`.
 * Returns null when none fits. Throws for other formats, too many pixels, damaged files, and past the deadline.
 */
export async function encodeRasterAsWebp(
  source: Uint8Array,
  options: { attempts: readonly EncodeAttempt[]; maxBytes: number; signal: AbortSignal; deadline: number },
): Promise<Buffer | null> {
  if (!isRasterImage(source)) throw new Error("The file is not a supported raster image.");
  for (const { size, quality } of options.attempts) {
    options.signal.throwIfAborted();
    const seconds = Math.max(1, Math.ceil((options.deadline - Date.now()) / 1000));
    const pipeline = sharp(source, { limitInputPixels: MAX_RASTER_PIXELS, animated: false, failOn: "error" })
      .rotate().resize({ width: size, height: size, fit: "inside", withoutEnlargement: true })
      .webp({ quality }).timeout({ seconds });
    const result = await abortable(pipeline.toBuffer(), options.signal, () => { pipeline.destroy(); });
    options.signal.throwIfAborted();
    if (result.byteLength <= options.maxBytes) return result;
  }
  return null;
}
