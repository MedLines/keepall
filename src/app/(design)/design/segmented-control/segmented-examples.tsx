"use client";

import { useState } from "react";
import { GridIcon, ListIcon } from "@/components/ui/primitives/icons";
import { SegmentedControl } from "@/components/ui/primitives/segmented-control";
import { DEFAULT_SHORTCUTS, shortcutLabel } from "@/domain/keyboard-shortcuts";
import type { LibraryLayout } from "@/domain/library-view";
import { useTranslations } from "@/i18n/use-translations";
import { NoteEditorControls } from "@/app/note-editor-controls";
import { PdfViewerControls, type ViewerControlSize } from "@/app/pdf-viewer-controls";

/** The library top bar's layout switch (library-top-bar.tsx), with its props and shortcut tooltips. */
export function LibraryLayoutSwitch() {
  const t = useTranslations("LibraryTopBar");
  const common = useTranslations("Common");
  const [layout, setLayout] = useState<LibraryLayout>("grid");
  const shortcut = DEFAULT_SHORTCUTS.toggleLayout;
  const withShortcut = (label: string) => common("withShortcut", { label, shortcut: shortcutLabel(shortcut) });
  return (
    <SegmentedControl variant="icon" label={t("layout")} className="library-layout-switch" thumbClassName="library-layout-thumb" data-layout={layout}
      value={layout} onChange={setLayout}
      choices={[
        { value: "grid", ariaLabel: t("gridView"), icon: <GridIcon />, tooltip: withShortcut(t("gridView")) },
        { value: "list", ariaLabel: t("listView"), icon: <ListIcon />, tooltip: withShortcut(t("listView")) },
      ]} />
  );
}

/** The real note editor controls (note-editor-controls.tsx): the format switch and the edit or preview switch. */
export function NoteControls() {
  const [format, setFormat] = useState<"plain" | "markdown">("plain");
  const [preview, setPreview] = useState(false);
  return <div className="w-full max-w-120"><NoteEditorControls format={format} preview={preview} onFormatChange={setFormat} onPreviewChange={setPreview} /></div>;
}

/**
 * The real PDF viewer controls (pdf-viewer-controls.tsx). `preview` wraps them as Quick Preview does, where the
 * toolbar's controls are 36px; `loading` leaves out the page count, as while the document opens.
 */
export function PdfControls({ controlSize = "lg", preview = false, loading = false }: { controlSize?: ViewerControlSize; preview?: boolean; loading?: boolean }) {
  const [view, setView] = useState<"scroll" | "pages">("scroll");
  const [zoom, setZoom] = useState("fit");
  const [page, setPage] = useState(1);
  const pageCount = loading ? undefined : 12;
  const controls = <PdfViewerControls controlSize={controlSize} view={view} page={page} pageCount={pageCount} zoom={zoom}
    onViewChange={setView} onZoomChange={setZoom}
    onPreviousPage={() => setPage(Math.max(1, page - 1))} onNextPage={() => setPage(Math.min(12, page + 1))} />;
  return <div className={`w-full ${preview ? "library-preview-surface" : ""}`}>{controls}</div>;
}
