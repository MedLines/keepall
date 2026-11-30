import { shortcutLabel, type ShortcutValidationError } from "@/domain/keyboard-shortcuts";
import type { Translations } from "@/i18n/use-translations";

/** The message for why a shortcut was rejected, from its code. */
export function shortcutValidationMessage(t: Translations<"KeyboardShortcuts">, error: ShortcutValidationError): string {
  return error.code === "already-assigned"
    ? t("errors.already-assigned", { shortcut: shortcutLabel(error.shortcut ?? "") })
    : t(`errors.${error.code}`);
}
