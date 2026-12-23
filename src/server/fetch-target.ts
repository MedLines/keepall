import { takeForRequest, type RateLimiter } from "./rate-limit";

const MAX_REQUEST_BYTES = 16_384;
const MAX_URL_CHARACTERS = 8_192;

export type FetchTarget =
  | { url: string }
  | { refused: "cross-origin" | "invalid" }
  | { refused: "rate-limited"; retryAfter: number };

/** Browsers send Origin on every POST, so a request without one is not from Keepall's pages. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin || request.headers.get("sec-fetch-site") === "cross-site") return false;
  try {
    const source = new URL(origin);
    // Next's internal URL can differ from the browser's host behind a proxy.
    const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? new URL(request.url).host).split(",")[0]!.trim().toLowerCase();
    return ["http:", "https:"].includes(source.protocol) && source.origin === origin && source.host === host;
  } catch { return false; /* Malformed and opaque origins cannot identify Keepall. */ }
}

async function readUrl(request: Request): Promise<string | null> {
  if (!request.body || Number(request.headers.get("content-length")) > MAX_REQUEST_BYTES) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0, text = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > MAX_REQUEST_BYTES) return null;
      text += decoder.decode(chunk.value, { stream: true });
    }
    const body: unknown = JSON.parse(text + decoder.decode());
    if (!body || typeof body !== "object" || !("url" in body) || typeof body.url !== "string") return null;
    return body.url.trim() && body.url.length <= MAX_URL_CHARACTERS ? body.url : null;
  } catch { return null; }
  finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
}

/** The one way in for routes that fetch an address the caller names: same origin, within its limit, small body. */
export async function readFetchTarget(request: Request, limiter: RateLimiter): Promise<FetchTarget> {
  if (!isSameOrigin(request)) return { refused: "cross-origin" };
  const retryAfter = takeForRequest(limiter, request);
  if (retryAfter > 0) return { refused: "rate-limited", retryAfter };
  const url = await readUrl(request);
  return url === null ? { refused: "invalid" } : { url };
}

/** The two preview routes answer a refusal the same way. */
export function fetchTargetRefusal(target: Extract<FetchTarget, { refused: string }>): Response {
  if (target.refused === "rate-limited") {
    return Response.json({ error: "Too many requests. Try again later." }, { status: 429, headers: { "Retry-After": String(target.retryAfter) } });
  }
  if (target.refused === "cross-origin") return Response.json({ error: "Request previews from Keepall." }, { status: 403 });
  return Response.json({ error: "Provide a valid URL." }, { status: 400 });
}
