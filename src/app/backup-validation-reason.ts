import type { BackupValidationError } from "@/domain/backup";
import { DocumentValidationError } from "@/domain/document";
import { ImageAnalysisError } from "@/domain/image-analysis";
import { ShortcutValidationError } from "@/domain/keyboard-shortcuts";
import { useTranslations, type Translations } from "@/i18n/use-translations";
import { itemErrorMessage } from "./item-error-message";
import { shortcutValidationMessage } from "./(app)/settings/shortcut-validation-message";

/** The message for why a backup was rejected, from its code and values. */
export function backupValidationReason(
  t: Translations<"BackupValidation">,
  shortcuts: Translations<"KeyboardShortcuts">,
  items: Translations<"ItemErrors">,
  error: BackupValidationError,
): string {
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
  return (error: BackupValidationError) => backupValidationReason(t, shortcuts, items, error);
}
