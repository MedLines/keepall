import { MAX_LOCAL_IMAGE_BYTES } from "@/domain/image";
import type { Translations } from "@/i18n/use-translations";

/** Why an import might run out of browser storage. */
export type StorageQuotaWarning =
  | { kind: "large-without-estimate" }
  | { kind: "nearly-full"; percent: number }
  | { kind: "large" };

/** Without a storage estimate, imports of at least this many megabytes get a warning. */
const LARGE_WITHOUT_ESTIMATE_MB = 50;

/**
 * Warn when a folder import would push browser storage near its limit.
 * Returns null when no warning is needed; format the warning with storageQuotaWarningText.
 */
export async function storageQuotaWarningForImport(
  additionalBytes: number,
): Promise<StorageQuotaWarning | null> {
  if (additionalBytes <= 0) {
    return null;
  }
  if (typeof navigator === "undefined" || !navigator.storage?.estimate) {
    if (additionalBytes >= LARGE_WITHOUT_ESTIMATE_MB * 1024 * 1024) {
      return { kind: "large-without-estimate" };
    }
    return null;
  }

  try {
    const estimate = await navigator.storage.estimate();
    const usage = estimate.usage ?? 0;
    const quota = estimate.quota ?? 0;
    if (quota <= 0) {
      return null;
    }
    const projected = usage + additionalBytes;
    const ratio = projected / quota;
    if (ratio >= 0.85) {
      return { kind: "nearly-full", percent: Math.round(ratio * 100) };
    }
    if (additionalBytes >= 100 * 1024 * 1024 && ratio >= 0.6) {
      return { kind: "large" };
    }
  } catch {
    return null;
  }

  return null;
}

export function storageQuotaWarningText(t: Translations<"StorageQuotaWarning">, warning: StorageQuotaWarning): string {
  switch (warning.kind) {
    case "nearly-full": return t("nearly-full", { percent: warning.percent });
    case "large-without-estimate": return t("large-without-estimate", { size: LARGE_WITHOUT_ESTIMATE_MB });
    case "large": return t("large");
  }
}

export function sumImportableFolderBytes(files: File[]): number {
  let total = 0;
  for (const file of files) {
    if (file.size > 0 && file.size <= MAX_LOCAL_IMAGE_BYTES) {
      total += file.size;
    }
  }
  return total;
}
