import type { BackupValidationError } from "@/domain/backup";
import { DocumentValidationError } from "@/domain/document";
import { ImageAnalysisError } from "@/domain/image-analysis";
import { ShortcutValidationError } from "@/domain/keyboard-shortcuts";
import { isolate } from "@/i18n/bidi";
import { useFormatLocale, useTranslations, type Translations } from "@/i18n/use-translations";
import type { MissingOriginals } from "@/domain/missing-originals";
import { itemErrorMessage } from "./item-error-message";
import { itemTitleText } from "./use-item-titles";
import { shortcutValidationMessage } from "./(app)/settings/shortcut-validation-message";

type Translators = {
  t: Translations<"BackupValidation">;
  shortcuts: Translations<"KeyboardShortcuts">;
  items: Translations<"ItemErrors">;
  titles: Translations<"ItemTitles">;
  locale: string | undefined;
};

function missingOriginalsText({ t, titles, locale }: Translators, { count, items, fixes, removal }: MissingOriginals): string {
  const names = items.map(({ title, inTrash }) =>
    t(inTrash ? "missingOriginals.itemInTrash" : "missingOriginals.item", { title: isolate(itemTitleText(titles, title)) }));
  const rest = count - items.length;
  if (rest > 0) names.push(t("missingOriginals.more", { count: rest }));
  const offers = (fix: MissingOriginals["fixes"][number]) => fixes.includes(fix) ? "yes" : "no";
  return t("reasons.export-original-missing", {
    count, items: new Intl.ListFormat(locale).format(names),
    note: offers("note"), image: offers("image"), article: offers("article"), removal,
  });
}

/** The message for why a backup was rejected, from its code and values. */
export function backupValidationReason(
  translators: Translators,
  error: BackupValidationError,
): string {
  const { t, shortcuts, items } = translators;
  if (error.code === "export-original-missing") return missingOriginalsText(translators, error.values as MissingOriginals);
  const cause = error.cause;
  if (error.code === "invalid-shortcuts" && cause instanceof ShortcutValidationError) {
    return shortcutValidationMessage(shortcuts, cause);
  }
  // Image analysis and document rejections carry their own codes, translated like any item error.
  if (error.code === "image-analysis" && cause instanceof ImageAnalysisError) return itemErrorMessage(items, cause);
  if ((error.code === "document-file" || error.code === "document-original-invalid") && cause instanceof DocumentValidationError) {
    return itemErrorMessage(items, cause);
  }
  // Every code's values are the arguments of its message; the parity test checks each pair.
  return t(`reasons.${error.code}`, error.values as never);
}

export function useBackupValidationReason() {
  const t = useTranslations("BackupValidation");
  const shortcuts = useTranslations("KeyboardShortcuts");
  const items = useTranslations("ItemErrors");
  const titles = useTranslations("ItemTitles");
  const locale = useFormatLocale();
  return (error: BackupValidationError) => backupValidationReason({ t, shortcuts, items, titles, locale }, error);
}
