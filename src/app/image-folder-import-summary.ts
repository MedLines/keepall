import type { ImageFolderImportSummary } from "@/domain/image-folder-import";
import type { Translations } from "@/i18n/use-translations";

type T = Translations<"ImageFolderImportSummary">;

/** "Images: 3 added, 1 already in library, 2 skipped." */
export function imageFolderImportStatus(t: T, summary: ImageFolderImportSummary): string {
  const skipped = summary.skippedOversize + summary.skippedInvalid + summary.skippedEmpty + summary.skippedRead;
  return t("status", { added: summary.added, reused: summary.reused, skipped });
}

/** Why files were skipped ("1 over 20 MiB; 2 empty"), or null when none were. */
export function imageFolderImportSkippedDetail(t: T, summary: ImageFolderImportSummary): string | null {
  const reasons = [
    summary.skippedOversize > 0 ? t("oversize", { count: summary.skippedOversize }) : null,
    summary.skippedInvalid > 0 ? t("unsupported", { count: summary.skippedInvalid }) : null,
    summary.skippedEmpty > 0 ? t("empty", { count: summary.skippedEmpty }) : null,
    summary.skippedRead > 0 ? t("unreadable", { count: summary.skippedRead }) : null,
  ].filter((reason): reason is string => reason !== null);
  return reasons.length ? reasons.join(t("detailSeparator")) : null;
}
