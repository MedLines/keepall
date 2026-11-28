import {
  isAllowedLocalImageMime,
  MAX_LOCAL_IMAGE_BYTES,
  normalizeImageMime,
} from "./image";

export type ImageFolderSkipReason = "oversize" | "invalid-mime" | "empty";

export type ImageFolderFileClassification =
  | { kind: "import"; mimeType: string }
  | { kind: "skip"; reason: ImageFolderSkipReason };

export type ImageFolderImportSummary = {
  added: number;
  reused: number;
  skippedOversize: number;
  skippedInvalid: number;
  skippedEmpty: number;
  skippedRead: number;
};

const EXTENSION_MIME: Record<string, string> = {
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

/** Drop path segments; use the file name only. */
export function imageFolderBaseName(fileName: string): string {
  const normalized = fileName.replace(/\\/g, "/");
  const segment = normalized.split("/").pop();
  return segment?.trim() ?? fileName.trim();
}

/** Title for a new image item from a folder file name. */
export function imageTitleFromFileName(fileName: string): string {
  const base = imageFolderBaseName(fileName);
  const withoutExt = base.replace(/\.[^.]+$/i, "").trim();
  return withoutExt || base || "Image";
}

/** Top-level folder name from a browser relative path (`Album/shot.jpg` → `Album`). */
export function imageFolderRootName(relativePath: string): string | null {
  const normalized = relativePath.replace(/\\/g, "/").trim();
  if (!normalized.includes("/")) {
    return null;
  }
  const root = normalized.split("/")[0]?.trim();
  return root || null;
}

/** Suggest a default collection from the picked folder’s root segment. */
export function suggestImageFolderCollectionName(
  files: { webkitRelativePath?: string; name: string }[],
): string {
  for (const file of files) {
    const path = file.webkitRelativePath?.trim();
    if (path) {
      const root = imageFolderRootName(path);
      if (root) {
        return root;
      }
    }
  }
  return "";
}

export function inferImageFolderMimeType(
  fileName: string,
  reportedMime: string,
): string {
  const normalized = normalizeImageMime(reportedMime);
  if (normalized && isAllowedLocalImageMime(normalized)) {
    return normalized;
  }
  const ext = imageFolderBaseName(fileName).match(/(\.[^.]+)$/i)?.[1]?.toLowerCase();
  if (ext && EXTENSION_MIME[ext]) {
    return EXTENSION_MIME[ext]!;
  }
  return normalized || reportedMime.trim().toLowerCase();
}

/** Size/mime gate before reading bytes. */
export function classifyImageFolderFile(
  fileName: string,
  byteLength: number,
  reportedMime: string,
): ImageFolderFileClassification {
  if (byteLength === 0) {
    return { kind: "skip", reason: "empty" };
  }
  if (byteLength > MAX_LOCAL_IMAGE_BYTES) {
    return { kind: "skip", reason: "oversize" };
  }
  const mimeType = inferImageFolderMimeType(fileName, reportedMime);
  if (!isAllowedLocalImageMime(mimeType)) {
    return { kind: "skip", reason: "invalid-mime" };
  }
  return { kind: "import", mimeType };
}
