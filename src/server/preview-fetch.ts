import { AddressLookupError, fetchPublicArticlePage } from "./article-http";
import { MAX_PREVIEW_HTML_CHARACTERS, readPageMetadata } from "./preview-html";
import { parsePreviewCandidateUrl, PreviewUrlBlockedError } from "./preview-ssrf";

export type LinkPreviewPayload = {
  title: string;
  description: string;
  imageUrl: string;
};

export class PreviewFetchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PreviewFetchError";
  }
}

const MAX_REDIRECTS = 5;
const MAX_BYTES = MAX_PREVIEW_HTML_CHARACTERS;
const FETCH_TIMEOUT_MS = 8_000;
const PAGE_ACCEPT = "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8";
/** Some sites (Amazon, for one) send a stub page when Accept-Language is missing. */
const PREVIEW_HEADERS = { "User-Agent": "KeepallPreview/1.0", "Accept-Language": "*" };

export type PreviewFetchOptions = {
  fetchImpl?: typeof fetch;
  assertUrl?: (url: string) => Promise<URL>;
};

export function parseOpenGraphHtml(html: string, pageUrl: string): LinkPreviewPayload {
  const { properties, title: titleTag } = readPageMetadata(html);
  const title = properties.get("og:title") || properties.get("twitter:title") || titleTag;
  const description =
    properties.get("og:description") || properties.get("twitter:description") || properties.get("description") || "";
  const rawImage = properties.get("og:image") || properties.get("twitter:image");

  let imageUrl = "";
  if (rawImage) {
    try {
      const absolute = new URL(rawImage, pageUrl);
      if (absolute.protocol === "http:" || absolute.protocol === "https:") {
        if (!absolute.username && !absolute.password) {
          imageUrl = absolute.toString();
        }
      }
    } catch {
      imageUrl = "";
    }
  }

  return {
    title: title.slice(0, 300),
    description: description.slice(0, 500),
    imageUrl: imageUrl.slice(0, 2000),
  };
}

async function readPreviewHtml(response: Response, pageUrl: string): Promise<LinkPreviewPayload> {
  if (!response.body) return parseOpenGraphHtml("", pageUrl);
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: false });
  let html = "";
  let bytes = 0;
  let checkedHead = false;
  // End of the text already searched for </head>, long enough to hold a tag split across chunks.
  let tail = "";

  try {
    while (bytes < MAX_BYTES) {
      const { done, value } = await reader.read();
      if (done) {
        html += decoder.decode();
        return parseOpenGraphHtml(html, pageUrl);
      }
      const chunk = value.subarray(0, MAX_BYTES - bytes);
      bytes += chunk.byteLength;
      const text = decoder.decode(chunk, { stream: true });
      html += text;

      if (!checkedHead) {
        tail += text;
        if (/<\/head[\s>]/i.test(tail)) {
          checkedHead = true;
          const preview = parseOpenGraphHtml(html, pageUrl);
          if (preview.title && preview.description && preview.imageUrl) return preview;
        }
        tail = tail.slice(-"</head".length);
      }
    }

    html += decoder.decode();
    const preview = parseOpenGraphHtml(html, pageUrl);
    if (preview.title || preview.description || preview.imageUrl) return preview;
    throw new PreviewFetchError("Response too large");
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

/**
 * Follow redirects to the final response and hand it to `read`. Every hop has its address checked and its socket
 * pinned to a checked address, and `read` runs inside the hop's time limit.
 */
export async function withPreviewResponse<T>(
  rawUrl: string,
  accept: string,
  failure: string,
  options: PreviewFetchOptions | undefined,
  read: (response: Response, url: string) => Promise<T>,
): Promise<T> {
  const fetchImpl = options?.fetchImpl ?? ((url, init) => fetchPublicArticlePage(String(url), init!.signal as AbortSignal, accept, PREVIEW_HEADERS));
  const assertUrl = options?.assertUrl ?? (async (url: string) => parsePreviewCandidateUrl(url));
  let current = rawUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const allowed = await assertUrl(current);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const response = await fetchImpl(allowed.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: { Accept: accept, ...PREVIEW_HEADERS },
      });
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        await response.body?.cancel();
        const location = response.headers.get("location");
        if (!location) throw new PreviewFetchError("Redirect missing location");
        try {
          current = new URL(location, allowed).toString();
        } catch {
          throw new PreviewFetchError("Redirect location is invalid");
        }
        continue;
      }

      if (!response.ok) {
        await response.body?.cancel();
        throw new PreviewFetchError(`Upstream responded with ${response.status}`);
      }

      return await read(response, allowed.toString());
    } catch (error) {
      if (error instanceof PreviewFetchError || error instanceof PreviewUrlBlockedError) throw error;
      // A host that does not resolve counts as a blocked address, so the client does not keep asking for it.
      if (error instanceof AddressLookupError) throw new PreviewUrlBlockedError(error.message);
      throw new PreviewFetchError(failure);
    } finally {
      clearTimeout(timer);
    }
  }

  throw new PreviewFetchError("Too many redirects");
}

export async function fetchLinkPreview(rawUrl: string, options?: PreviewFetchOptions): Promise<LinkPreviewPayload> {
  return withPreviewResponse(rawUrl, PAGE_ACCEPT, "Could not fetch URL", options, async (response, url) => {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType && !contentType.includes("text/html") && !contentType.includes("application/xhtml")) {
      await response.body?.cancel();
      throw new PreviewFetchError("Unsupported content type");
    }
    return readPreviewHtml(response, url);
  });
}

export { PreviewUrlBlockedError };
