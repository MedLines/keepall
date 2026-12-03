"use client";

import { useState } from "react";
import { Button } from "@/components/ui/primitives/button";
import { ScrollArea } from "@/components/ui/primitives/scroll-area";
import { ScrollTextarea } from "@/components/ui/primitives/scroll-textarea";
import { useTranslations } from "@/i18n/use-translations";
import { captureStyles } from "@/app/capture-styles";
import { NoteContent } from "@/app/note-content";
import { NoteEditorControls } from "@/app/note-editor-controls";
import { NoteFormatControl } from "@/components/ui/composed/note-format-control";
import { useDesignTranslations } from "@/i18n/design";

/** The notes column of the Edit item dialog (item-edit-dialog.tsx): label, the real editor controls, then the field or its preview. */
export function EditItemNotes() {
  const t = useTranslations("ItemEditDialog");
  const sample = useDesignTranslations();
  const [notes, setNotes] = useState(sample("samples.note"));
  const [format, setFormat] = useState<"plain" | "markdown">("plain");
  const [preview, setPreview] = useState(false);
  return (
    <div className="flex h-80 w-full max-w-120 flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {preview
          ? <span className="text-sm font-medium text-text-primary">{t("notes")}</span>
          : <label htmlFor="design-item-edit-notes" className="text-sm font-medium text-text-primary">{t("notes")}</label>}
        <NoteEditorControls format={format} preview={preview} onFormatChange={setFormat} onPreviewChange={setPreview} />
      </div>
      {preview ? (
        <ScrollArea role="region" aria-label={t("notesPreview")} className="ui-field min-h-0 flex-1" viewportClassName="scroll-fade">
          <div className="px-3 py-3 text-text-primary"><NoteContent content={notes} format={format} /></div>
        </ScrollArea>
      ) : (
        <ScrollTextarea id="design-item-edit-notes"
          className="ui-field min-h-0 w-full flex-1 resize-none px-3 py-3 text-base font-normal leading-7 [scrollbar-gutter:stable]"
          value={notes} onChange={(event) => setNotes(event.target.value)} />
      )}
    </div>
  );
}

/** Editing a note in place (note-editor.tsx): the field and the Cancel and Save buttons under it. */
export function NoteEditorField() {
  const t = useTranslations("NoteEditorForm");
  const sample = useDesignTranslations();
  const [content, setContent] = useState(sample("samples.markdown"));
  return (
    <div className="flex w-full max-w-120 flex-col gap-3">
      <ScrollTextarea aria-label={t("content")}
        className="ui-field h-64 min-h-40 w-full resize-none rounded-input [scrollbar-gutter:stable] px-4 py-3 text-sm disabled:opacity-60"
        value={content} onChange={(event) => setContent(event.target.value)} />
      <div className="flex flex-wrap justify-end gap-2">
        <Button>{t("cancel")}</Button>
        <Button variant="primary">{t("save")}</Button>
      </div>
    </div>
  );
}

/** The note on a link in the capture drawer (capture-host.tsx), empty with its placeholder. */
export function CaptureLinkNote() {
  const t = useTranslations("Capture");
  const [note, setNote] = useState("");
  const [format, setFormat] = useState<"plain" | "markdown">("plain");
  return (
    <div className={`${captureStyles["note-editor"]} w-full max-w-120`}>
      <div className={captureStyles["note-head"]}>
        <label className={captureStyles["field-label"]} htmlFor="design-capture-link-note">{t("yourNoteOptional")}</label>
        <NoteEditorControls format={format} preview={false} onFormatChange={setFormat} onPreviewChange={() => {}} />
      </div>
      <ScrollTextarea id="design-capture-link-note" className={captureStyles["note-input"]} placeholder={t("linkNotePlaceholder")} value={note} onChange={(event) => setNote(event.target.value)} />
    </div>
  );
}

/** My note in the Edit document dialog (document-edit-dialog.tsx) while a save runs: everything disabled. */
export function DocumentNoteSaving() {
  const t = useTranslations("DocumentEditDialog");
  const sample = useDesignTranslations();
  return (
    <div className="grid w-full max-w-120 gap-3">
      <NoteFormatControl format="plain" disabled onChange={() => {}} />
      <label className="grid gap-2 text-sm font-medium">{t("myNote")}
        <ScrollTextarea className="ui-field min-h-24 resize-y px-3 py-2 font-normal" defaultValue={sample("samples.note")} disabled />
      </label>
    </div>
  );
}
