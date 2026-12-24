import type { SavedArticle } from "./article";
import { isHttpUrl } from "./classify";
import type { NoteItem } from "./note";
import { withoutLinkScreenshotFields, type LinkScreenshot } from "./link-screenshot";

export type LinkPreviewStatus = "idle" | "pending" | "ready" | "failed";

/** Why preview stopped: try again later vs never. null = no outstanding retry. */
export type LinkPreviewRetry = "network" | "none";

/** Pending enrich older than this is treated as dead (crash / sleep). */
export const LINK_PREVIEW_PENDING_LEASE_MS = 2 * 60 * 1000;

export type LinkItem = {
  id: string;
  type: "link";
  title: string;
  url: string;
  /** User-written note; unrelated to website previewDescription. */
  noteContent?: string;
  /** Absence means plain text for older links. */
  noteFormat?: "markdown";
  article?: SavedArticle;
  previewStatus: LinkPreviewStatus;
  previewTitle: string;
  previewDescription: string;
  previewImageUrl: string;
  /** Local asset id for offline preview bytes; null if none. */
  previewAssetId: string | null;
  previewRetry: LinkPreviewRetry | null;
  /** When pending/last attempt started; used for the dead-lease check. */
  previewAttemptedAt: number | null;
  /** Viewport captures added from the extension, in capture order. */
  screenshots?: LinkScreenshot[];
  /** Card cover chosen by the user; absent means automatic (see linkCoverAssetId). */
  coverAssetId?: string;
  tagIds: string[];
  collectionIds: string[];
  createdAt: number;
  updatedAt: number;
  /** Present while the item is in Trash. */
  deletedAt?: number;
};

export type CreateLinkInput = {
  title?: string;
  url: string;
  noteContent?: string;
  noteFormat?: "plain" | "markdown";
};

export type LinkPreviewFields = {
  previewStatus: LinkPreviewStatus;
  previewTitle: string;
  previewDescription: string;
  previewImageUrl: string;
  previewAssetId: string | null;
  previewRetry: LinkPreviewRetry | null;
  previewAttemptedAt: number | null;
};

export const EMPTY_LINK_PREVIEW: LinkPreviewFields = {
  previewStatus: "idle",
  previewTitle: "",
  previewDescription: "",
  previewImageUrl: "",
  previewAssetId: null,
  previewRetry: null,
  previewAttemptedAt: null,
};

export class LinkValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LinkValidationError";
  }
}

const PREVIEW_STATUSES = new Set<string>([
  "idle",
  "pending",
  "ready",
  "failed",
]);

const PREVIEW_RETRIES = new Set<string>(["network", "none"]);

/** Fill missing preview fields on older IndexedDB / backup link rows. */
export function coerceLinkPreviewFields(
  raw: Partial<LinkPreviewFields> | null | undefined,
): LinkPreviewFields {
  const status = raw?.previewStatus;
  const assetId = raw?.previewAssetId;
  const retry = raw?.previewRetry;
  const attemptedAt = raw?.previewAttemptedAt;
  return {
    previewStatus:
      typeof status === "string" && PREVIEW_STATUSES.has(status)
        ? (status as LinkPreviewStatus)
        : "idle",
    previewTitle: typeof raw?.previewTitle === "string" ? raw.previewTitle : "",
    previewDescription:
      typeof raw?.previewDescription === "string" ? raw.previewDescription : "",
    previewImageUrl:
      typeof raw?.previewImageUrl === "string" ? raw.previewImageUrl : "",
    previewAssetId: typeof assetId === "string" && assetId ? assetId : null,
    previewRetry:
      typeof retry === "string" && PREVIEW_RETRIES.has(retry)
        ? (retry as LinkPreviewRetry)
        : null,
    previewAttemptedAt:
      typeof attemptedAt === "number" && Number.isFinite(attemptedAt)
        ? attemptedAt
        : null,
  };
}

/** True when a wake should call enrich again for this link. */
export function linkNeedsPreviewRetry(
  link: LinkItem,
  now = Date.now(),
): boolean {
  if (link.previewRetry === "none") {
    return false;
  }
  if (link.previewRetry === "network") {
    return true;
  }
  if (link.previewStatus === "failed") {
    // Older rows before Slice 27 had no reason; treat as retryable.
    return true;
  }
  if (link.previewStatus === "pending") {
    const started = link.previewAttemptedAt ?? link.updatedAt;
    return now - started >= LINK_PREVIEW_PENDING_LEASE_MS;
  }
  return false;
}

const SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;
/**
 * `example.com:8443/x` or `localhost:3000`, which SCHEME alone would read as a scheme. The name needs a dot or must be
 * localhost: a bare word before digits can be a real scheme, as in `tel:911`.
 */
const HOST_AND_PORT = /^(?:localhost|[a-z0-9-]+(?:\.[a-z0-9-]+)+):\d+(?:[/?#]|$)/i;

/** The trimmed address, with `https://` in front when it has no scheme. */
export function withScheme(raw: string): string {
  const address = raw.trim();
  return !SCHEME.test(address) || HOST_AND_PORT.test(address) ? `https://${address}` : address;
}

/**
 * Compare key for “same page?”. Not what we store on first save.
 * Lowercases host, strips www., trailing slash, hash, and the scheme's default port; defaults https.
 * The `linkUrlKeys` table stores these keys: when this rule changes, raise LINK_URL_KEY_VERSION.
 */
export function normalizeLinkUrl(raw: string): string | null {
  if (!raw.trim()) {
    return null;
  }

  try {
    const url = new URL(withScheme(raw));
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }

    let host = url.host.toLowerCase();
    if (host.startsWith("www.")) {
      host = host.slice(4);
    }

    let path = url.pathname;
    if (path.length > 1 && path.endsWith("/")) {
      path = path.slice(0, -1);
    }

    const protocol = url.protocol === "http:" ? "http:" : "https:";
    return `${protocol}//${host}${path}${url.search}`;
  } catch {
    return null;
  }
}

/** Ask before changing collection when the existing link is already filed. */
export function captureCollectionConflict(
  existingCollectionName: string | null,
  nextCollectionName: string | null,
): boolean {
  if (!existingCollectionName) {
    return false;
  }
  return existingCollectionName !== nextCollectionName;
}

/** Ask before changing tags when both existing and capture have tags. */
export function captureTagConflict(
  existingTagNames: string[],
  nextTagNames: string[],
): boolean {
  if (existingTagNames.length === 0 || nextTagNames.length === 0) {
    return false;
  }
  const existing = new Set(
    existingTagNames.map((name) => name.trim().toLowerCase()).filter(Boolean),
  );
  const next = new Set(
    nextTagNames.map((name) => name.trim().toLowerCase()).filter(Boolean),
  );
  if (existing.size !== next.size) {
    return true;
  }
  for (const name of existing) {
    if (!next.has(name)) {
      return true;
    }
  }
  return false;
}

export function buildLink(
  input: CreateLinkInput,
  options?: { id?: string; now?: number },
): LinkItem {
  const url = input.url.trim();

  if (!isHttpUrl(url)) {
    throw new LinkValidationError("Enter an http or https URL");
  }

  const now = options?.now ?? Date.now();

  return {
    id: options?.id ?? crypto.randomUUID(),
    type: "link",
    title: (input.title ?? "").trim(),
    url,
    ...(input.noteContent?.trim() ? { noteContent: input.noteContent.trim() } : {}),
    ...(input.noteFormat === "markdown" ? { noteFormat: "markdown" as const } : {}),
    ...EMPTY_LINK_PREVIEW,
    tagIds: [],
    collectionIds: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function applyLinkEdit(
  link: LinkItem,
  input: { url: string; title?: string; noteContent?: string; noteFormat?: "plain" | "markdown" },
  options?: { now?: number },
): LinkItem {
  const url = input.url.trim();

  if (!isHttpUrl(url)) {
    throw new LinkValidationError("Enter an http or https URL");
  }

  const urlChanged = url !== link.url;
  return {
    // Captures describe the old page, so a new URL starts without them.
    ...(urlChanged ? withoutLinkScreenshotFields(link) : link),
    url,
    title: input.title !== undefined ? input.title.trim() : link.title,
    ...(input.noteContent !== undefined ? { noteContent: input.noteContent.trim() } : {}),
    ...(input.noteFormat !== undefined
      ? { noteFormat: input.noteFormat === "markdown" ? "markdown" as const : undefined }
      : {}),
    ...(urlChanged ? { ...EMPTY_LINK_PREVIEW, article: undefined } : {}),
    updatedAt: options?.now ?? Date.now(),
  };
}

/** True when a link edit clears the URL, which saves the link as a note. */
export function isLinkToNoteEdit(input: { url: string }): boolean {
  return !input.url.trim();
}

/**
 * Turn a link into a note when its URL is removed. The note keeps the link's
 * id, organization, and dates; page previews and saved articles are dropped.
 */
export function linkToNote(
  link: LinkItem,
  input: { title?: string; noteContent?: string; noteFormat?: "plain" | "markdown" },
  options?: { now?: number },
): NoteItem {
  const markdown = (input.noteFormat ?? (link.noteFormat === "markdown" ? "markdown" : "plain")) === "markdown";
  const raw = input.noteContent ?? link.noteContent ?? "";
  if (!raw.trim()) {
    throw new LinkValidationError("Add a URL, or write a note to save this without one");
  }
  const { collectionAddedAt } = link as LinkItem & { collectionAddedAt?: number };
  return {
    id: link.id,
    type: "note",
    title: (input.title ?? link.title).trim(),
    content: markdown ? raw : raw.trim(),
    ...(markdown ? { format: "markdown" as const } : {}),
    tagIds: link.tagIds,
    collectionIds: link.collectionIds,
    ...(collectionAddedAt !== undefined ? { collectionAddedAt } : {}),
    createdAt: link.createdAt,
    updatedAt: options?.now ?? Date.now(),
  };
}

export function applyLinkPreviewResult(
  link: LinkItem,
  result:
    | { status: "ready"; title: string; description: string; imageUrl: string }
    | { status: "failed"; retry?: LinkPreviewRetry },
  options?: { now?: number },
): LinkItem {
  const now = options?.now ?? Date.now();
  if (result.status === "failed") {
    return {
      ...link,
      previewStatus: "failed",
      previewRetry: result.retry ?? "network",
      previewAttemptedAt: now,
      updatedAt: now,
    };
  }

  return {
    ...link,
    previewStatus: "ready",
    previewTitle: result.title.trim(),
    previewDescription: result.description.trim(),
    previewImageUrl: result.imageUrl.trim(),
    // New metadata may point at a different image; clear until bytes are stored.
    previewAssetId: null,
    // Bytes still needed → network until store succeeds or marks none.
    previewRetry: result.imageUrl.trim() ? "network" : null,
    previewAttemptedAt: now,
    updatedAt: now,
  };
}

export function applyLinkPreviewAssetId(
  link: LinkItem,
  previewAssetId: string | null,
  options?: { now?: number },
): LinkItem {
  return {
    ...link,
    previewAssetId,
    previewRetry: previewAssetId ? null : link.previewRetry,
    updatedAt: options?.now ?? Date.now(),
  };
}

export function applyLinkPreviewRetry(
  link: LinkItem,
  previewRetry: LinkPreviewRetry | null,
  options?: { now?: number },
): LinkItem {
  const now = options?.now ?? Date.now();
  return {
    ...link,
    previewRetry,
    previewAttemptedAt: now,
    updatedAt: now,
  };
}

export function markLinkPreviewPending(
  link: LinkItem,
  options?: { now?: number },
): LinkItem {
  const now = options?.now ?? Date.now();
  return {
    ...link,
    previewStatus: "pending",
    previewRetry: null,
    previewAttemptedAt: now,
    updatedAt: now,
  };
}

export function linkListTitle(link: LinkItem): string {
  if (link.title) {
    return link.title;
  }

  if (link.article?.title) return link.article.title;

  if (link.previewTitle) {
    return link.previewTitle;
  }

  try {
    return new URL(link.url).hostname;
  } catch {
    return link.url;
  }
}
