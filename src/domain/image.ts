import { isHttpUrl } from "./classify";
import { retainImageAnalysis, validateImageAnalysis, type ImageAnalysis } from "./image-analysis";

export const MAX_LOCAL_IMAGE_BYTES = 20 * 1024 * 1024;

const ALLOWED_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/avif",
]);

export type ImageItem = {
  id: string;
  type: "image";
  title: string;
  sourceFileName?: string;
  /** Ordered gallery; cover / grid preview is always index 0. */
  assetIds: string[];
  analysis?: ImageAnalysis[];
  sourceUrl: string;
  caption: string;
  /** Absence means plain text for older images. */
  captionFormat?: "markdown";
  tagIds: string[];
  collectionIds: string[];
  createdAt: number;
  updatedAt: number;
  /** Present while the item is in Trash. */
  deletedAt?: number;
};

export type CreateImageInput = {
  /** First (and initially only) asset. Becomes `assetIds: [assetId]`. */
  assetId: string;
  title?: string;
  sourceFileName?: string;
  sourceUrl?: string;
  caption?: string;
  captionFormat?: "plain" | "markdown";
};

/** Raw row may still have legacy `assetId` before coerce. */
export type ImageFieldsRaw = Partial<ImageItem> & { assetId?: string };

export type ImageValidationCode =
  | "unsupported-type" | "empty" | "too-large" | "asset-required" | "slide-out-of-range"
  | "last-image" | "invalid-source" | "gallery-images-only";

/** `code` is what the interface translates; the English `message` is for logs and agents. */
export class ImageValidationError extends Error {
  constructor(readonly code: ImageValidationCode, message: string) {
    super(message);
    this.name = "ImageValidationError";
  }
}

export function normalizeImageMime(mimeType: string): string {
  return mimeType.split(";")[0]?.trim().toLowerCase() ?? "";
}

export function isAllowedLocalImageMime(mimeType: string): boolean {
  return ALLOWED_MIMES.has(normalizeImageMime(mimeType));
}

export function assertLocalImageFile(file: Pick<Blob, "size" | "type">): string {
  const mime = normalizeImageMime(file.type);
  if (!isAllowedLocalImageMime(mime)) {
    throw new ImageValidationError("unsupported-type", "Use a PNG, JPEG, GIF, WebP, or AVIF image");
  }
  if (file.size === 0) throw new ImageValidationError("empty", "Image file is empty");
  if (file.size > MAX_LOCAL_IMAGE_BYTES) {
    throw new ImageValidationError("too-large", "Image must be 20 MiB or smaller");
  }
  return mime;
}

export function assertLocalImageBytes(bytes: Uint8Array, mimeType: string): string {
  return assertLocalImageFile({ size: bytes.byteLength, type: mimeType });
}

/**
 * When an image is preferred from a mixed clipboard, keep accompanying text:
 * http(s) → sourceUrl; other text → caption.
 */
export function textFieldsFromAccompanyingText(text: string): {
  sourceUrl: string;
  caption: string;
} {
  const trimmed = text.trim();
  if (!trimmed) {
    return { sourceUrl: "", caption: "" };
  }
  if (isHttpUrl(trimmed)) {
    return { sourceUrl: trimmed, caption: "" };
  }
  return { sourceUrl: "", caption: trimmed };
}

export function imageCoverAssetId(image: Pick<ImageItem, "assetIds">): string {
  return image.assetIds[0] ?? "";
}

/** Append at end. Cover (index 0) stays put. */
export function appendImageAsset(
  image: ImageItem,
  assetId: string,
  options?: { now?: number },
): ImageItem {
  const id = assetId.trim();
  if (!id) {
    throw new ImageValidationError("asset-required", "Image asset is required");
  }
  return {
    ...image,
    assetIds: [...image.assetIds, id],
    updatedAt: options?.now ?? Date.now(),
  };
}

export function replaceImageAssetAt(
  image: ImageItem,
  index: number,
  assetId: string,
  options?: { now?: number },
): ImageItem {
  const id = assetId.trim();
  if (!id) {
    throw new ImageValidationError("asset-required", "Image asset is required");
  }
  if (index < 0 || index >= image.assetIds.length) {
    throw new ImageValidationError("slide-out-of-range", "Image slide is out of range");
  }
  const assetIds = [...image.assetIds];
  assetIds[index] = id;
  return {
    ...image,
    assetIds,
    analysis: retainImageAnalysis(image.analysis, assetIds),
    updatedAt: options?.now ?? Date.now(),
  };
}

export function removeImageAssetAt(
  image: ImageItem,
  index: number,
  options?: { now?: number },
): ImageItem {
  if (image.assetIds.length <= 1) {
    throw new ImageValidationError("last-image", "Delete the item instead of removing its last image");
  }
  if (index < 0 || index >= image.assetIds.length) {
    throw new ImageValidationError("slide-out-of-range", "Image slide is out of range");
  }
  return {
    ...image,
    assetIds: image.assetIds.filter((_, assetIndex) => assetIndex !== index),
    analysis: retainImageAnalysis(image.analysis, image.assetIds.filter((_, assetIndex) => assetIndex !== index)),
    updatedAt: options?.now ?? Date.now(),
  };
}

export function clampImageSlideIndex(
  assetIds: string[],
  slide: number,
): number {
  if (assetIds.length === 0) {
    return 0;
  }
  if (!Number.isFinite(slide) || slide < 0) {
    return 0;
  }
  return Math.min(Math.floor(slide), assetIds.length - 1);
}

export function buildImage(
  input: CreateImageInput,
  options?: { id?: string; now?: number },
): ImageItem {
  return buildImageFromAssetIds(
    {
      assetIds: [input.assetId],
      title: input.title,
      sourceFileName: input.sourceFileName,
      sourceUrl: input.sourceUrl,
      caption: input.caption,
      captionFormat: input.captionFormat,
    },
    options,
  );
}

export function buildImageFromAssetIds(
  input: {
    assetIds: string[];
    title?: string;
    sourceFileName?: string;
    sourceUrl?: string;
    caption?: string;
    captionFormat?: "plain" | "markdown";
  },
  options?: { id?: string; now?: number },
): ImageItem {
  const assetIds = input.assetIds
    .map((id) => id.trim())
    .filter(Boolean);
  if (assetIds.length === 0) {
    throw new ImageValidationError("asset-required", "Image asset is required");
  }

  const sourceUrl = (input.sourceUrl ?? "").trim();
  if (sourceUrl && !isHttpUrl(sourceUrl)) {
    throw new ImageValidationError("invalid-source", "Source must be an http or https URL");
  }

  const now = options?.now ?? Date.now();

  return {
    id: options?.id ?? crypto.randomUUID(),
    type: "image",
    title: (input.title ?? "").trim(),
    ...(input.sourceFileName ? { sourceFileName: input.sourceFileName } : {}),
    assetIds,
    sourceUrl,
    caption: (input.caption ?? "").trim(),
    ...(input.captionFormat === "markdown" ? { captionFormat: "markdown" as const } : {}),
    tagIds: [],
    collectionIds: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function applyImageEdit(
  image: ImageItem,
  input: { title?: string; sourceUrl?: string; caption?: string; captionFormat?: "plain" | "markdown" },
  options?: { now?: number },
): ImageItem {
  const sourceUrl =
    input.sourceUrl !== undefined ? input.sourceUrl.trim() : image.sourceUrl;
  if (sourceUrl && !isHttpUrl(sourceUrl)) {
    throw new ImageValidationError("invalid-source", "Source must be an http or https URL");
  }

  return {
    ...image,
    sourceUrl,
    title: input.title !== undefined ? input.title.trim() : image.title,
    caption:
      input.caption !== undefined ? input.caption.trim() : image.caption,
    ...(input.captionFormat !== undefined
      ? { captionFormat: input.captionFormat === "markdown" ? "markdown" as const : undefined }
      : {}),
    updatedAt: options?.now ?? Date.now(),
  };
}

/** The image's display title, or null when it has none and the interface names it "Image". */
export function imageListTitle(image: ImageItem): string | null {
  if (image.title) {
    return image.title;
  }
  if (image.caption) {
    return image.captionFormat === "markdown"
      ? image.caption.replace(/^\s{0,3}#{1,6}\s+/, "").split(/\r?\n/)[0] ?? null
      : image.caption;
  }
  if (image.sourceUrl) {
    try {
      return new URL(image.sourceUrl).hostname;
    } catch {
      return image.sourceUrl;
    }
  }
  return null;
}

function coerceAssetIds(raw: ImageFieldsRaw | null | undefined): string[] {
  if (Array.isArray(raw?.assetIds)) {
    const fromList = raw.assetIds
      .filter((id): id is string => typeof id === "string")
      .map((id) => id.trim())
      .filter(Boolean);
    if (fromList.length > 0) {
      return fromList;
    }
  }
  const legacy = typeof raw?.assetId === "string" ? raw.assetId.trim() : "";
  return legacy ? [legacy] : [];
}

export function coerceImageFields(
  raw: ImageFieldsRaw | null | undefined,
): Pick<ImageItem, "assetIds" | "sourceUrl" | "caption" | "captionFormat" | "title" | "sourceFileName" | "analysis"> {
  return {
    title: typeof raw?.title === "string" ? raw.title : "",
    ...(typeof raw?.sourceFileName === "string" ? { sourceFileName: raw.sourceFileName } : {}),
    assetIds: coerceAssetIds(raw),
    ...(raw?.analysis ? { analysis: coerceAnalysis(raw.analysis, coerceAssetIds(raw)) } : {}),
    sourceUrl: typeof raw?.sourceUrl === "string" ? raw.sourceUrl : "",
    caption: typeof raw?.caption === "string" ? raw.caption : "",
    ...(raw?.captionFormat === "markdown" ? { captionFormat: "markdown" as const } : {}),
  };
}

function coerceAnalysis(raw: ImageAnalysis[], assetIds: string[]): ImageAnalysis[] {
  try { return validateImageAnalysis(retainImageAnalysis(raw, assetIds), assetIds); } catch { return []; }
}
