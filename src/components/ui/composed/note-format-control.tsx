"use client";

import { MarkdownIcon, PlainTextIcon } from "@/components/ui/primitives/icons";
import { SegmentedControl } from "@/components/ui/primitives/segmented-control";
import { useTranslations } from "@/i18n/use-translations";

type Props = {
  format: "plain" | "markdown";
  disabled?: boolean;
  onChange: (format: "plain" | "markdown") => void;
};

/**
 * Plain text or Markdown switch for a note's format, as the note editor, document edit dialog and inspect panel show it.
 *
 * @import import { NoteFormatControl } from "@/components/ui/composed/note-format-control";
 */
export function NoteFormatControl({ format, disabled = false, onChange }: Props) {
  const t = useTranslations("NoteEditor");
  return <SegmentedControl label={t("format")} value={format} disabled={disabled} onChange={onChange} className="w-60"
    choices={[
      { value: "plain", label: t("plain"), icon: <PlainTextIcon /> },
      { value: "markdown", label: t("markdown"), icon: <MarkdownIcon /> },
    ]} />;
}
