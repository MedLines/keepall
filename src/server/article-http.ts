import { lookup } from "node:dns/promises";
import { request as httpRequest, type IncomingMessage, type RequestOptions } from "node:http";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import { pipeline, Readable, Transform } from "node:stream";
import { constants, createBrotliDecompress, createGunzip, createInflateRaw } from "node:zlib";
import { isBlockedIpAddress, parsePreviewCandidateUrl, PreviewUrlBlockedError } from "./preview-ssrf";

/** Time one address gets to connect before the next is tried. Long enough for a lost first packet to be sent again. */
const CONNECT_ATTEMPT_MS = 2_000;

export class AddressLookupError extends Error {
  constructor(options?: ErrorOptions) {
    super("URL host could not be resolved", options);
    this.name = "AddressLookupError";
  }
}

export async function resolveArticleAddress(raw: string, resolveDns: typeof lookup = lookup) {
  const url = parsePreviewCandidateUrl(raw);
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  const family = isIP(hostname);
  const addresses = family
    ? [{ address: hostname, family }]
    : await resolveDns(hostname, { all: true }).catch((cause: unknown) => { throw new AddressLookupError({ cause }); });
  if (!addresses.length || addresses.some(({ address }) => isBlockedIpAddress(address))) {
    throw new PreviewUrlBlockedError("URL host resolves to a blocked address");
  }
  return { url, addresses };
}

// Sync flush accepts a stream cut short, as browsers do.
const ZLIB_FLUSH = { flush: constants.Z_SYNC_FLUSH, finishFlush: constants.Z_SYNC_FLUSH };
const BROTLI_FLUSH = { flush: constants.BROTLI_OPERATION_FLUSH, finishFlush: constants.BROTLI_OPERATION_FLUSH };

/** Some servers send `deflate` without its two-byte zlib header. Dropping the header lets both be read the same way. */
function dropZlibHeader(): Transform {
  let left: number | undefined;
  return new Transform({
    transform(chunk: Buffer, _encoding, done) {
      left ??= (chunk[0]! & 0x0f) === 8 ? 2 : 0;
      const dropped = Math.min(left, chunk.byteLength);
      left -= dropped;
      done(null, chunk.subarray(dropped));
    },
  });
}

/** Requests ask for `identity`, but some servers compress anyway. An unknown encoding is read as it came, as fetch does. */
function decode(incoming: IncomingMessage, encoding: string): Readable | null {
  // Destroying either end of a pipeline destroys the other; the reader sees the error.
  if (encoding === "gzip" || encoding === "x-gzip") return pipeline(incoming, createGunzip(ZLIB_FLUSH), () => {});
  if (encoding === "br") return pipeline(incoming, createBrotliDecompress(BROTLI_FLUSH), () => {});
  if (encoding === "deflate") return pipeline(incoming, dropZlibHeader(), createInflateRaw(ZLIB_FLUSH), () => {});
  return null;
}

/**
 * The body is decompressed only as fast as it is read, and every caller stops reading at its own byte limit, so that
 * limit counts decompressed bytes and a small response cannot expand past it.
 */
function toResponse(incoming: IncomingMessage): Response {
  const headers = new Headers();
  for (const [key, value] of Object.entries(incoming.headers)) {
    if (value !== undefined) headers.set(key, Array.isArray(value) ? value.join(", ") : value);
  }
  const status = incoming.statusCode ?? 502;
  if ([204, 205, 304].includes(status)) {
    // These have no body to read. One sent anyway must not keep downloading.
    incoming.destroy();
    return new Response(null, { status, headers });
  }
  const decoded = decode(incoming, (headers.get("content-encoding") ?? "").trim().toLowerCase());
  if (decoded) {
    headers.delete("content-encoding");
    headers.delete("content-length");
    // Compressed data marks its own end. A server that keeps sending after it must not keep downloading.
    decoded.once("end", () => incoming.destroy());
  }
  return new Response(Readable.toWeb(decoded ?? incoming) as ReadableStream<Uint8Array>, { status, headers });
}

/** Pin the socket's lookup to the approved addresses; DNS cannot change between validation and connect. */
export async function fetchPublicArticlePage(
  raw: string,
  signal: AbortSignal,
  accept = "text/html,application/xhtml+xml",
  extraHeaders: Record<string, string> = {},
): Promise<Response> {
  let abort: (() => void) | undefined;
  const resolved = await Promise.race([
    resolveArticleAddress(raw),
    new Promise<never>((_, reject) => {
      abort = () => reject(signal.reason);
      if (signal.aborted) abort();
      else signal.addEventListener("abort", abort, { once: true });
    }),
  ]).finally(() => { if (abort) signal.removeEventListener("abort", abort); });
  const { url, addresses } = resolved;
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const options: RequestOptions & { autoSelectFamily: boolean; autoSelectFamilyAttemptTimeout: number } = {
      method: "GET", signal, agent: false,
      // Every address was checked, so when one does not connect the next may be tried.
      autoSelectFamily: true, autoSelectFamilyAttemptTimeout: CONNECT_ATTEMPT_MS,
      lookup: (_hostname, { all }, callback) => {
        if (all) callback(null, addresses);
        else callback(null, addresses[0]!.address, addresses[0]!.family);
      },
      headers: { Accept: accept, "Accept-Encoding": "identity", "User-Agent": "KeepallReader/1.0", ...extraHeaders },
    };
    const request = (url.protocol === "https:" ? httpsRequest : httpRequest)(url, options, response => {
      // Response refuses statuses such as LinkedIn's 999. Thrown from this callback, that would end the process.
      try { resolve(toResponse(response)); }
      catch (error) { response.destroy(); reject(error); }
    });
    request.once("error", reject);
    // Node reports a switch to another protocol (101) with neither a response nor an error, only by closing.
    request.once("close", () => reject(new Error("The connection closed without a response")));
    request.end();
  });
}
