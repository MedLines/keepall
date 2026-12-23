import { fetchTargetRefusal, readFetchTarget } from "@/server/fetch-target";
import {
  fetchPreviewImage,
  PreviewFetchError,
  PreviewUrlBlockedError,
} from "@/server/preview-image-fetch";
import { optimizePreviewImage } from "@/server/preview-image-optimize";
import { createRateLimiter, PREVIEW_RATE_LIMIT } from "@/server/rate-limit";

export const runtime = "nodejs";
const limiter = createRateLimiter(PREVIEW_RATE_LIMIT);

export async function POST(request: Request) {
  const target = await readFetchTarget(request, limiter);
  if ("refused" in target) return fetchTargetRefusal(target);

  try {
    const source = await fetchPreviewImage(target.url);
    const image = await optimizePreviewImage(source.bytes);
    return new Response(Buffer.from(image.bytes), {
      status: 200,
      headers: {
        "Content-Type": image.mimeType,
        "Cache-Control": "no-store",
      },
    });
  } catch (caught) {
    if (caught instanceof PreviewUrlBlockedError) {
      return Response.json({ error: "URL is not allowed" }, { status: 400 });
    }
    if (caught instanceof PreviewFetchError && caught.message === "Image too large") {
      return Response.json({ error: "Image too large" }, { status: 413 });
    }
    return Response.json({ error: "Could not fetch image" }, { status: 502 });
  }
}
