import type { BackupValidationError } from "@/domain/backup";
import { ImageAnalysisValidationError } from "@/domain/image-analysis";
import { shortcutLabel, ShortcutValidationError } from "@/domain/keyboard-shortcuts";
import { useTranslations, type Translations } from "@/i18n/use-translations";

/** The message for why a backup was rejected, from its code and values. */
export function backupValidationReason(
  t: Translations<"BackupValidation">,
  shortcuts: Translations<"KeyboardShortcuts">,
  error: BackupValidationError,
): string {
  const cause = error.cause;
  if (error.code === "invalid-shortcuts" && cause instanceof ShortcutValidationError) {
    return cause.code === "already-assigned"
      ? shortcuts("errors.already-assigned", { shortcut: shortcutLabel(cause.shortcut ?? "") })
      : shortcuts(`errors.${cause.code}`);
  }
  if (error.code === "image-analysis" && cause instanceof ImageAnalysisValidationError) {
    return t(`imageAnalysis.${cause.code}`);
  }
  // A document's own rejection (filename, encoding, PDF text) has no code yet, so it reads as raised.
  if ((error.code === "document-file" || error.code === "document-original-invalid") && cause instanceof Error) {
    return cause.message;
  }
  // Every code's values are the arguments of its message; the parity test checks each pair.
  return t(`reasons.${error.code}`, error.values as never);
}

export function useBackupValidationReason() {
  const t = useTranslations("BackupValidation");
  const shortcuts = useTranslations("KeyboardShortcuts");
  return (error: BackupValidationError) => backupValidationReason(t, shortcuts, error);
}
