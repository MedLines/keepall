import { fetchTargetRefusal, readFetchTarget } from "@/server/fetch-target";
import { fetchLinkPreview, PreviewUrlBlockedError } from "@/server/preview-fetch";
import { createRateLimiter, PREVIEW_RATE_LIMIT } from "@/server/rate-limit";

export const runtime = "nodejs";
const limiter = createRateLimiter(PREVIEW_RATE_LIMIT);

export async function POST(request: Request) {
  const target = await readFetchTarget(request, limiter);
  if ("refused" in target) return fetchTargetRefusal(target);

  try {
    const preview = await fetchLinkPreview(target.url);
    return Response.json({
      title: preview.title,
      description: preview.description,
      imageUrl: preview.imageUrl,
    });
  } catch (caught) {
    if (caught instanceof PreviewUrlBlockedError) {
      return Response.json({ error: "URL is not allowed" }, { status: 400 });
    }
    return Response.json({ error: "Could not fetch preview" }, { status: 502 });
  }
}
