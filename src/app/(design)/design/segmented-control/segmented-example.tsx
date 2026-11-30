"use client";

import { useState } from "react";
import { EditIcon, EyeIcon, GridIcon, ListIcon, MarkdownIcon, PlainTextIcon } from "@/components/ui/icons";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useTranslations } from "@/i18n/use-translations";

export type SegmentedKind = "layout" | "format" | "mode";

/**
 * One live SegmentedControl on the design site, keeping its own choice: the library layout (icon variant),
 * the note format or the note mode (text variant).
 */
export function SegmentedExample({ kind, end = false, disabled = false, className }: { kind: SegmentedKind; end?: boolean; disabled?: boolean; className?: string }) {
  const t = useTranslations("SiteDesign");
  const [layout, setLayout] = useState<"grid" | "list">(end ? "list" : "grid");
  const [format, setFormat] = useState<"plain" | "markdown">(end ? "markdown" : "plain");
  const [mode, setMode] = useState<"edit" | "preview">(end ? "preview" : "edit");
  if (kind === "layout") {
    return (
      <SegmentedControl variant="icon" label={t("segmentedControl.layout")} value={layout} onChange={setLayout} disabled={disabled} className={className}
        choices={[
          { value: "grid", ariaLabel: t("segmentedControl.grid"), icon: <GridIcon />, tooltip: t("segmentedControl.grid") },
          { value: "list", ariaLabel: t("segmentedControl.list"), icon: <ListIcon />, tooltip: t("segmentedControl.list") },
        ]} />
    );
  }
  if (kind === "format") {
    return (
      <SegmentedControl label={t("segmentedControl.format")} value={format} onChange={setFormat} disabled={disabled} className={className}
        choices={[
          { value: "plain", label: <span>{t("segmentedControl.plain")}</span>, icon: <PlainTextIcon /> },
          { value: "markdown", label: <span>{t("segmentedControl.markdown")}</span>, icon: <MarkdownIcon /> },
        ]} />
    );
  }
  return (
    <SegmentedControl label={t("segmentedControl.mode")} value={mode} onChange={setMode} disabled={disabled} className={className}
      choices={[
        { value: "edit", label: <span>{t("segmentedControl.edit")}</span>, icon: <EditIcon /> },
        { value: "preview", label: <span>{t("segmentedControl.preview")}</span>, icon: <EyeIcon /> },
      ]} />
  );
}
