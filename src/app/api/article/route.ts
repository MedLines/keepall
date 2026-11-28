import { ArticleCaptureError, fetchArticle } from "@/server/article-fetch";
import { PreviewUrlBlockedError } from "@/server/preview-ssrf";
import type { ArticleCaptureCode } from "@/domain/article";

export const runtime = "nodejs";
const headers = { "Cache-Control": "no-store" };
const MAX_REQUEST_BYTES = 16_384;

/** `code` is what Keepall translates; `error` stays English for other readers and logs. */
function failure(code: ArticleCaptureCode, error: string, status: number) {
  return Response.json({ error, code }, { status, headers });
}

async function readUrl(request: Request): Promise<string> {
  if (!request.body) throw new Error("Missing request");
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0, text = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > MAX_REQUEST_BYTES) throw new Error("Request too large");
      text += decoder.decode(chunk.value, { stream: true });
    }
    const body: unknown = JSON.parse(text + decoder.decode());
    if (!body || typeof body !== "object" || !("url" in body) || typeof body.url !== "string" || !body.url.trim() || body.url.length > 8192) throw new Error("Missing URL");
    return body.url;
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    // Next's internal URL can differ from the browser's host behind a proxy.
    const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? new URL(request.url).host).split(",")[0]!.trim().toLowerCase();
    let sameOrigin = false;
    try {
      const source = new URL(origin);
      sameOrigin = ["http:", "https:"].includes(source.protocol) && source.origin === origin && source.host === host;
    } catch { /* Malformed and opaque origins cannot identify Keepall. */ }
    if (!sameOrigin) return failure("cross-origin", "Save articles from Keepall.", 403);
  }
  let url: string;
  try { url = await readUrl(request); }
  catch { return failure("invalid-url", "Provide a valid article URL.", 400); }
  try { return Response.json(await fetchArticle(url), { headers }); }
  catch (error) {
    if (error instanceof PreviewUrlBlockedError) return failure("blocked-url", "This URL cannot be captured. Use a public website URL without credentials.", 400);
    if (error instanceof ArticleCaptureError) return failure(error.code, error.message, 422);
    return failure("failed", "Couldn't save this article. Try again later.", 422);
  }
}
