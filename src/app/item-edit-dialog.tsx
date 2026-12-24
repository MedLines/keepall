"use client";

import { ScrollArea } from "@/components/ui/primitives/scroll-area";
import { ScrollTextarea } from "@/components/ui/primitives/scroll-textarea";

import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/ui/composed/confirm-dialog";
import { useDirtyDismissal } from "./use-dirty-dismissal";
import { ModalDialog } from "@/components/ui/composed/modal-dialog";
import { assertLocalImageBytes, assertLocalImageFile, ImageValidationError } from "@/domain/image";
import { NoteEditor } from "./note-editor";
import type { ImageItem } from "@/domain/image";
import type { LinkItem } from "@/domain/link";
import type { NoteItem, NoteText } from "@/domain/note";
import { insertNoteImageMarker, joinNoteVersions, noteImageAssetIds, noteImageMarkers, removeNoteImageMarkerAt } from "@/domain/note";
import { itemText, type ItemText, type NewerItemText } from "@/domain/item-text";
import type { VideoItem } from "@/domain/video";
import type { DocumentItem } from "@/domain/document";
import { NoteContent } from "./note-content";
import { NoteEditorControls } from "./note-editor-controls";
import { DocumentEditDialog } from "./document-edit-dialog";
import { Button } from "@/components/ui/primitives/button";
import { TextField } from "@/components/ui/primitives/text-field";
import { useTranslations } from "@/i18n/use-translations";
import { useItemErrorMessage } from "./item-error-message";
import { NewerItemTextNotice } from "./newer-item-text-notice";
import { useNewerItemText, withNewerNotes } from "./use-newer-item-text";

export type ImageDetailsDraft = {
  title: string;
  caption: string;
  captionFormat: "plain" | "markdown";
  sourceUrl: string;
};

export type VideoDetailsDraft = {
  title: string;
  noteContent: string;
  noteFormat: "plain" | "markdown";
};

export type DocumentDetailsDraft = {
  title: string;
  content?: string;
  noteContent: string;
  noteFormat: "plain" | "markdown";
};

export type LinkDetailsDraft = {
  url: string;
  title: string;
  noteContent: string;
  noteFormat: "plain" | "markdown";
};

type NoteImageUpload = { id: string; bytes: Uint8Array; mimeType: string };
type PendingNoteImage = NoteImageUpload & { url: string };

export type NoteDetailsDraft = {
  images?: NoteImageUpload[];
  /** The stored text this draft started from; a save passes it on so newer text is never overwritten. */
  base: NoteText;
  content: string;
  format: "plain" | "markdown";
};

type CommonProps = {
  open: boolean;
  busy: boolean;
  error: string | null;
  onOpenChange: (open: boolean) => void;
};

export type ItemEditProps<Draft> = CommonProps & {
  /** The stored fields the last save would have replaced although they changed since the editor opened; it wrote nothing. */
  conflict?: NewerItemText | null;
  /** `base` is the stored text the draft started from; a save passes it on so newer text is never overwritten. */
  onSave: (draft: Draft, base: ItemText) => void;
};

function MediaItemEditDialog({
  media,
  initial,
  open,
  busy,
  error,
  conflict = null,
  onSave,
  onOpenChange,
}: ItemEditProps<ItemText> & {
  media: "image" | "video" | "link" | "document";
  initial: ItemText;
}) {
  const t = useTranslations("ItemEditDialog");
  const [baseline] = useState(initial);
  const [title, setTitle] = useState(initial.title);
  const [notes, setNotes] = useState(initial.notes.content);
  const [format, setFormat] = useState(initial.notes.format);
  const [sourceUrl, setSourceUrl] = useState(initial.url ?? "");
  const [preview, setPreview] = useState(false);
  const newerText = useNewerItemText(baseline, conflict, error);
  const notesRef = useRef<HTMLTextAreaElement | null>(null);
  const saveRef = useRef<HTMLButtonElement | null>(null);
  const dismissal = useDirtyDismissal(open && (title !== baseline.title || notes !== baseline.notes.content || format !== baseline.notes.format || sourceUrl !== (baseline.url ?? "")), () => onOpenChange(false), busy);

  function addNewerNotes(newer: NewerItemText) {
    if (newer.notes) {
      const joined = withNewerNotes({ content: notes, format }, newer.notes);
      setNotes(joined.content);
      setFormat(joined.format);
    }
    newerText.markAdded(newer);
    // Preview has no text field, and the button that had focus is about to go.
    (notesRef.current ?? saveRef.current)?.focus();
  }

  const submitLabel = media === "link" && !sourceUrl.trim() ? t("saveAsNote") : t("saveChanges");

  return (
    <ModalDialog
      open={open} busy={busy} onOpenChange={onOpenChange} size="editor"
      onDismiss={dismissal.requestDismiss} onFocusCapture={dismissal.rememberFocus}
      title={t(`title.${media}`)}
      description={t(`description.${media}`)}
      onSubmit={() => onSave({ title, url: sourceUrl, notes: { content: notes, format } }, newerText.takeBase())}
      footer={<>
        <Button onClick={() => onOpenChange(false)} disabled={busy}>
          {t("cancel")}
        </Button>
        <Button
          ref={saveRef}
          variant="primary"
          type="submit"
          disabled={busy}
        >
          {busy ? t("saving") : submitLabel}
        </Button>
      </>}
    >
      <TextField
        label={media === "image" ? t("titleOptional") : t("titleField")}
        value={title}
        hint={newerText.titleHint}
        onChange={(event) => setTitle(event.target.value)}
      />
      <div className="flex min-h-76 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {preview ? (
            <span className="text-sm font-medium text-text-primary">
              {media === "link" ? t("myNoteOptional") : t("notes")}
            </span>
          ) : (
            <label htmlFor="item-edit-notes" className="text-sm font-medium text-text-primary">
              {media === "link" ? t("myNoteOptional") : t("notes")}
            </label>
          )}
          <NoteEditorControls format={format} preview={preview} disabled={busy} onFormatChange={setFormat} onPreviewChange={setPreview} />
        </div>
        {preview ? (
          <ScrollArea role="region" aria-label={t("notesPreview")} className="ui-field min-h-0 flex-1" viewportClassName="scroll-fade">
          <div className="px-3 py-3 text-text-primary">
            <NoteContent content={notes} format={format} />
          </div></ScrollArea>
        ) : (
          <ScrollTextarea
            id="item-edit-notes"
            ref={notesRef}
            className="ui-field min-h-0 w-full flex-1 resize-none px-3 py-3 text-base font-normal leading-7 [scrollbar-gutter:stable]"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        )}
      </div>
      {media === "image" || media === "link" ? <SourceUrlField media={media} value={sourceUrl} newerHint={newerText.urlHint} onChange={setSourceUrl} /> : null}
      <NewerItemTextNotice newerText={newerText} disabled={busy} onAdd={addNewerNotes} />
      <ConfirmDialog {...dismissal.confirmationProps} />
    </ModalDialog>
  );
}

function SourceUrlField({ media, value, newerHint, onChange }: { media: "image" | "link"; value: string; newerHint?: string; onChange: (value: string) => void }) {
  // A link without a URL is saved as a note (see updateLink).
  const t = useTranslations("ItemEditDialog");
  const savesAsNote = media === "link" && !value.trim();
  return (
    <TextField
      label={media === "link" ? t("url") : t("sourceUrlOptional")}
      inputMode="url"
      value={value}
      hint={newerHint ?? (savesAsNote ? t("savesAsNote") : undefined)}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

export function ImageItemEditDialog({ item, onSave, ...props }: ItemEditProps<ImageDetailsDraft> & {
  item: ImageItem;
}) {
  return <MediaItemEditDialog
    {...props}
    media="image"
    initial={itemText(item)}
    onSave={({ title, url = "", notes }, base) => onSave({ title, caption: notes.content, captionFormat: notes.format, sourceUrl: url }, base)}
  />;
}

export function VideoItemEditDialog({ item, onSave, ...props }: ItemEditProps<VideoDetailsDraft> & {
  item: VideoItem;
}) {
  return <MediaItemEditDialog
    {...props}
    media="video"
    initial={itemText(item)}
    onSave={({ title, notes }, base) => onSave({ title, noteContent: notes.content, noteFormat: notes.format }, base)}
  />;
}

export function DocumentItemEditDialog({ item, onSave, ...props }: ItemEditProps<DocumentDetailsDraft> & {
  item: DocumentItem;
}) {
  if (item.format === "pdf") return <MediaItemEditDialog {...props} media="document" initial={itemText(item)}
    onSave={({ title, notes }, base) => onSave({ title, noteContent: notes.content, noteFormat: notes.format }, base)} />;
  return <DocumentEditDialog {...props} item={item} onSave={onSave} />;
}

export function LinkItemEditDialog({ item, onSave, ...props }: ItemEditProps<LinkDetailsDraft> & {
  item: LinkItem;
}) {
  return <MediaItemEditDialog
    {...props}
    media="link"
    initial={itemText(item)}
    onSave={({ title, url = "", notes }, base) => onSave({ url, title, noteContent: notes.content, noteFormat: notes.format }, base)}
  />;
}

export function NoteItemEditDialog({ item, onSave, open, busy, error, conflict = null, missingImageId = null, onOpenChange }: CommonProps & {
  item: NoteItem;
  /** The stored note, when the last save found text newer than the draft's base and wrote nothing. */
  conflict?: NoteItem | null;
  /** The image the last save couldn't find in the library, so it wrote nothing. */
  missingImageId?: string | null;
  onSave: (draft: NoteDetailsDraft) => void;
}) {
  const t = useTranslations("ItemEditDialog");
  const itemError = useItemErrorMessage();
  const [content, setContent] = useState(item.content);
  const [format, setFormat] = useState<"plain" | "markdown">(item.format === "markdown" ? "markdown" : "plain");
  const [images, setImages] = useState<PendingNoteImage[]>([]);
  const imagesRef = useRef<PendingNoteImage[]>([]);
  const generationRef = useRef(0);
  const [preparing, setPreparing] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const disabled = busy || preparing;
  const [baseline] = useState<Required<NoteText>>({ content: item.content, format: item.format === "markdown" ? "markdown" : "plain" });
  // The newer version already copied into the draft, which the next save may therefore replace.
  const [added, setAdded] = useState<NoteItem | null>(null);
  const unresolved = conflict !== null && conflict !== added;
  // Follows the draft, so the message names the right image and goes once that image is removed.
  const missingImage = noteImageMarkers(content).findIndex((marker) => marker.assetId === missingImageId) + 1;
  const saveError = unresolved ? t("noteChangedElsewhere") : missingImage ? t("noteImageMissing", { number: missingImage }) : error;
  const fieldRef = useRef<HTMLTextAreaElement | null>(null);
  const editorRef = useRef<HTMLDivElement | null>(null);
  const saveRef = useRef<HTMLButtonElement | null>(null);
  const addNewerRef = useRef<HTMLButtonElement | null>(null);
  const dismissal = useDirtyDismissal(open && (content !== baseline.content || format !== baseline.format || images.some((image) => noteImageAssetIds(content).includes(image.id))), () => onOpenChange(false), disabled);

  useEffect(() => () => {
    generationRef.current += 1;
    for (const image of imagesRef.current) URL.revokeObjectURL(image.url);
  }, []);

  // On a phone these messages, at the end of the editor, sit below the fold of the dialog's scroll area.
  const imageMissing = missingImage > 0;
  useEffect(() => {
    if (unresolved) addNewerRef.current?.scrollIntoView?.({ block: "nearest" });
    else if (imageMissing) editorRef.current?.scrollIntoView?.({ block: "end" });
  }, [unresolved, imageMissing]);

  async function addImages(files: File[], start: number, end: number) {
    const generation = generationRef.current;
    setPreparing(true);
    try {
      const validated = await Promise.all(files.map(async (file) => {
        assertLocalImageFile(file);
        const bytes = new Uint8Array(await file.arrayBuffer());
        const mimeType = assertLocalImageBytes(bytes, file.type);
        return { file, bytes, mimeType };
      }));
      if (generation !== generationRef.current) return;
      const prepared = validated.map(({ file, bytes, mimeType }) => ({
        id: crypto.randomUUID(), bytes, mimeType, url: URL.createObjectURL(file),
      }));
      imagesRef.current = [...imagesRef.current, ...prepared];
      setImages(imagesRef.current);
      setContent((current) => {
        let next = current;
        let at = start;
        let through = end;
        for (const image of prepared) {
          next = insertNoteImageMarker(next, at, through, image.id);
          at = next.indexOf(`keepall-image:${image.id}`, at) + `keepall-image:${image.id}`.length + 1;
          through = at;
        }
        return next;
      });
      setImageError(null);
    } catch (caught) {
      if (generation === generationRef.current) {
        setImageError(caught instanceof ImageValidationError ? itemError(caught) : t("imageAddFailed"));
      }
    } finally {
      if (generation === generationRef.current) setPreparing(false);
    }
  }

  function removeImage(index: number) {
    const marker = noteImageMarkers(content)[index];
    if (!marker) return;
    const next = removeNoteImageMarkerAt(content, index);
    setContent(next);
    if (noteImageAssetIds(next).includes(marker.assetId)) return;
    const removed = imagesRef.current.find((image) => image.id === marker.assetId);
    if (!removed) return;
    URL.revokeObjectURL(removed.url);
    imagesRef.current = imagesRef.current.filter((image) => image.id !== marker.assetId);
    setImages(imagesRef.current);
  }

  function addNewerText(newer: NoteItem) {
    setContent((current) => joinNoteVersions(current, newer.content));
    // A plain draft survives as Markdown, but Markdown saved as plain loses its headings and checklists.
    if (newer.format === "markdown") setFormat("markdown");
    setAdded(newer);
    // Preview has no text field, and the button that had focus is about to go.
    (fieldRef.current ?? saveRef.current)?.focus();
  }

  function save() {
    if (disabled) return;
    setImageError(null);
    const referenced = new Set(noteImageAssetIds(content));
    const base = added ?? baseline;
    onSave({ content, format, base: { content: base.content, format: base.format }, images: images.filter((image) => referenced.has(image.id)).map(({ id, bytes, mimeType }) => ({ id, bytes, mimeType })) });
  }

  return (
    <ModalDialog
      open={open} busy={disabled} onOpenChange={onOpenChange}
      onDismiss={dismissal.requestDismiss} onFocusCapture={dismissal.rememberFocus}
      title={t("editNote")} description={t("editNoteDescription")} size="editor" initialFocus={fieldRef}
      onSubmit={save}
      footer={<>
        <Button disabled={disabled} onClick={() => onOpenChange(false)}>{t("cancelEdit")}</Button>
        <Button ref={saveRef} variant="primary" type="submit" disabled={disabled}>{busy ? t("saving") : t("saveNote")}</Button>
      </>}
    >
      <div ref={editorRef} className="scroll-mb-5"><NoteEditor
        content={content} format={format} error={saveError ?? imageError}
        busy={disabled} saving={busy} showActions={false}
        setFirstEditField={(node) => { fieldRef.current = node; }} onContentChange={setContent} onFormatChange={setFormat}
        onSaveShortcut={(event, action) => {
          if ((event.ctrlKey || event.metaKey) && event.key === "Enter") { event.preventDefault(); action(); }
        }}
        onSave={save} onCancel={() => onOpenChange(false)}
        onAddImages={(files, start, end) => void addImages(files, start, end)}
        onRemoveImage={removeImage} pendingImageUrls={new Map(images.map((image) => [image.id, image.url]))}
      /></div>
      {saveError && imageError ? <p role="alert" className="text-sm text-text-danger">{imageError}</p> : null}
      {unresolved ? <Button ref={addNewerRef} className="scroll-mb-5 self-start" disabled={disabled} onClick={() => addNewerText(conflict)}>{t("addNewerText")}</Button> : null}
      {added && !saveError ? <p role="status" className="text-sm text-text-secondary">{t("newerTextAdded")}</p> : null}
      <ConfirmDialog {...dismissal.confirmationProps} />
    </ModalDialog>
  );
}
