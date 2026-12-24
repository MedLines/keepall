import { ArticleCaptureError, fetchArticle } from "@/server/article-fetch";
import { readFetchTarget } from "@/server/fetch-target";
import { PreviewUrlBlockedError } from "@/server/preview-ssrf";
import { createRateLimiter } from "@/server/rate-limit";
import type { ArticleCaptureCode } from "@/domain/article";

export const runtime = "nodejs";
const headers = { "Cache-Control": "no-store" };
/** People save articles one at a time, and each capture can fetch a page and its images. */
const limiter = createRateLimiter({ limit: 30, windowMs: 60_000 });

/** `code` is what Keepall translates; `error` stays English for other readers and logs. */
function failure(code: ArticleCaptureCode, error: string, status: number, extraHeaders?: Record<string, string>) {
  return Response.json({ error, code }, { status, headers: { ...headers, ...extraHeaders } });
}

export async function POST(request: Request) {
  const target = await readFetchTarget(request, limiter);
  if ("refused" in target) {
    if (target.refused === "cross-origin") return failure("cross-origin", "Save articles from Keepall.", 403);
    if (target.refused === "rate-limited") {
      return failure("failed", "Couldn't save this article. Try again later.", 429, { "Retry-After": String(target.retryAfter) });
    }
    return failure("invalid-url", "Provide a valid article URL.", 400);
  }
  try { return Response.json(await fetchArticle(target.url), { headers }); }
  catch (error) {
    if (error instanceof PreviewUrlBlockedError) return failure("blocked-url", "This URL cannot be captured. Use a public website URL without credentials.", 400);
    if (error instanceof ArticleCaptureError) return failure(error.code, error.message, 422);
    return failure("failed", "Couldn't save this article. Try again later.", 422);
  }
}
