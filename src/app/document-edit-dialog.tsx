"use client";

import { ScrollTextarea } from "@/components/ui/primitives/scroll-textarea";

import { useRef, useState } from "react";
import { useTranslations } from "@/i18n/use-translations";
import type { DocumentItem } from "@/domain/document";
import { ModalDialog } from "@/components/ui/composed/modal-dialog";
import { ConfirmDialog } from "@/components/ui/composed/confirm-dialog";
import { itemText, type NewerItemText } from "@/domain/item-text";
import type { DocumentDetailsDraft, ItemEditProps } from "./item-edit-dialog";
import { NewerItemTextNotice } from "./newer-item-text-notice";
import { useNewerItemText, withNewerNotes, withNewerText } from "./use-newer-item-text";
import { DocumentText } from "./document-content";
import { NoteFormatControl } from "@/components/ui/composed/note-format-control";
import { useDocumentText } from "./use-document-text";
import { useDirtyDismissal } from "./use-dirty-dismissal";
import { Button } from "@/components/ui/primitives/button";
import { TextField } from "@/components/ui/primitives/text-field";

type Props = ItemEditProps<DocumentDetailsDraft> & { item: DocumentItem };

export function DocumentEditDialog(props: Props) {
  const t = useTranslations("DocumentEditDialog");
  const { state, retry } = useDocumentText(props.item);
  if (state.status === "ready") return <LoadedDocumentEditor key={`${props.item.id}:${props.item.assetId}`} {...props} initialContent={state.text} />;
  return <ModalDialog open={props.open} busy={props.busy} title={t("title")} size="editor"
    description={t("description")}
    onOpenChange={props.onOpenChange} footer={<Button size="lg" onClick={() => props.onOpenChange(false)}>{t("close")}</Button>}>
    {state.status === "loading" ? <p role="status">{t("loading")}</p> : <div className="grid justify-items-start gap-3">
      <p role="alert">{t("loadFailed")}</p>
      <Button size="lg" onClick={retry}>{t("retry")}</Button>
    </div>}
  </ModalDialog>;
}

function LoadedDocumentEditor({ item, initialContent, open, busy, error, conflict = null, onOpenChange, onSave }: Props & { initialContent: string }) {
  const t = useTranslations("DocumentEditDialog");
  const [title, setTitle] = useState(item.title);
  const [content, setContent] = useState(initialContent);
  const [notes, setNotes] = useState(item.noteContent);
  const [noteFormat, setNoteFormat] = useState<"plain" | "markdown">(item.noteFormat ?? "plain");
  const [preview, setPreview] = useState(false);
  const newerText = useNewerItemText(itemText(item, initialContent), conflict, error);
  const contentRef = useRef<HTMLTextAreaElement | null>(null);
  const notesRef = useRef<HTMLTextAreaElement | null>(null);
  const saveRef = useRef<HTMLButtonElement | null>(null);
  const dirty = title !== item.title || content !== initialContent || notes !== item.noteContent || noteFormat !== (item.noteFormat ?? "plain");
  const dismissal = useDirtyDismissal(open && dirty, () => onOpenChange(false), busy);

  function addNewerText(newer: NewerItemText) {
    if (newer.content !== undefined) setContent(withNewerText(content, newer.content));
    if (newer.notes) {
      const joined = withNewerNotes({ content: notes, format: noteFormat }, newer.notes);
      setNotes(joined.content);
      setNoteFormat(joined.format);
    }
    newerText.markAdded(newer);
    // Preview has no text field, and the button that had focus is about to go.
    ((newer.content !== undefined ? contentRef : notesRef).current ?? saveRef.current)?.focus();
  }

  return <>
    <ModalDialog open={open} busy={busy} title={t("title")} size="editor"
      description={t("description")}
      onOpenChange={onOpenChange} onDismiss={dismissal.requestDismiss} onFocusCapture={dismissal.rememberFocus}
      onSubmit={() => onSave({ title, content, noteContent: notes, noteFormat }, newerText.takeBase())}
      footer={<>
        <Button size="lg" disabled={busy} onClick={() => dismissal.requestDismiss({ cancel: () => {} })}>{t("cancel")}</Button>
        <Button ref={saveRef} type="submit" variant="primary" size="lg" disabled={busy}>{busy ? t("saving") : t("save")}</Button>
      </>}>
      <TextField label={t("titleLabel")} value={title} hint={newerText.titleHint} disabled={busy} onChange={(event) => setTitle(event.target.value)} />
      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="document-edit-content" className="text-sm font-medium">{item.format === "markdown" ? t("markdownContent") : t("textContent")}</label>
          <Button size="lg" disabled={busy} aria-pressed={preview} onClick={() => setPreview(!preview)}>{preview ? t("editText") : t("preview")}</Button>
        </div>
        {preview ? <section aria-label={t("filePreview")} className="rounded-input border border-border-control p-4"><DocumentText text={content} format={item.format} /></section>
          : <ScrollTextarea id="document-edit-content" ref={contentRef} className="ui-field min-h-64 resize-y px-3 py-3 text-sm" value={content} disabled={busy} onChange={(event) => setContent(event.target.value)} />}
      </div>
      <details className="rounded-input border border-border-control p-4" open={Boolean(item.noteContent)}>
        <summary className="cursor-pointer text-sm font-medium">{t("personalNote")}</summary>
        <div className="mt-4 grid gap-3">
          <NoteFormatControl format={noteFormat} disabled={busy} onChange={setNoteFormat} />
          <label className="grid gap-2 text-sm font-medium">{t("myNote")}
            <ScrollTextarea ref={notesRef} className="ui-field min-h-24 resize-y px-3 py-2 font-normal" value={notes} disabled={busy} onChange={(event) => setNotes(event.target.value)} />
          </label>
        </div>
      </details>
      <NewerItemTextNotice newerText={newerText} disabled={busy} onAdd={addNewerText} />
    </ModalDialog>
    <ConfirmDialog {...dismissal.confirmationProps} />
  </>;
}
