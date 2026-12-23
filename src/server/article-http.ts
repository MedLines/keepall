import { lookup } from "node:dns/promises";
import { request as httpRequest, type IncomingMessage, type RequestOptions } from "node:http";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import { pipeline, Readable } from "node:stream";
import { constants, createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import { isBlockedIpAddress, parsePreviewCandidateUrl, PreviewUrlBlockedError } from "./preview-ssrf";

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
  return { url, address: addresses[0]! };
}

/** Requests ask for `identity`, but some servers compress anyway. */
function createDecoder(encoding: string) {
  // Sync flush accepts a stream cut short, as browsers do.
  const flush = { flush: constants.Z_SYNC_FLUSH, finishFlush: constants.Z_SYNC_FLUSH };
  if (encoding === "gzip" || encoding === "x-gzip") return createGunzip(flush);
  if (encoding === "deflate") return createInflate(flush);
  if (encoding === "br") return createBrotliDecompress({ flush: constants.BROTLI_OPERATION_FLUSH, finishFlush: constants.BROTLI_OPERATION_FLUSH });
  throw new Error("Unsupported content encoding");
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
    incoming.resume();
    return new Response(null, { status, headers });
  }
  let body: Readable = incoming;
  const encoding = (headers.get("content-encoding") ?? "").trim().toLowerCase();
  if (encoding && encoding !== "identity") {
    // Destroying either stream destroys the other; the reader sees the error.
    body = pipeline(incoming, createDecoder(encoding), () => {});
    headers.delete("content-encoding");
    headers.delete("content-length");
  }
  return new Response(Readable.toWeb(body) as ReadableStream<Uint8Array>, { status, headers });
}

/** Pin the socket's lookup to an approved address; DNS cannot change between validation and connect. */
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
  const { url, address } = resolved;
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const options: RequestOptions & { autoSelectFamily: boolean } = {
      method: "GET", signal, agent: false, autoSelectFamily: false,
      lookup: (_hostname, _options, callback) => callback(null, address.address, address.family),
      headers: { Accept: accept, "Accept-Encoding": "identity", "User-Agent": "KeepallReader/1.0", ...extraHeaders },
    };
    const request = (url.protocol === "https:" ? httpsRequest : httpRequest)(url, options, response => {
      // Response refuses statuses such as LinkedIn's 999. Thrown from this callback, that would end the process.
      try { resolve(toResponse(response)); }
      catch (error) { response.destroy(); reject(error); }
    });
    request.once("error", reject);
    request.end();
  });
}
