"use client";

import { ScrollArea } from "@/components/ui/scroll-area";
import { ScrollTextarea } from "@/components/ui/scroll-textarea";

import { useEffect, useId, useRef } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import { cardSecondaryLine } from "@/domain/card-display";
import { clampImageSlideIndex } from "@/domain/image";
import type { Item } from "@/domain/item";
import { linkCanManualPreviewFetch } from "@/domain/preview-enrich";
import { itemMediaLayoutId } from "@/domain/library-view";
import { uiMotion } from "@/components/ui/motion-tokens";
import { LibraryItemMedia } from "./library-item-media";
import { ItemTagChips } from "./item-tag-chips";
import type { PendingMutation } from "./library-item";
import type { OrgNameSuggestion } from "./org-name-suggest";
import { ItemOrganizerDrawer } from "./item-organizer-drawer";
import { DeleteIcon, LayersIcon } from "@/components/ui/icons";
import { requestManualPreviewEnrich } from "./preview-enrich-coordinator";
import { NoteContent } from "./note-content";
import { NoteEditor } from "./note-editor";
import { NoteFormatControl } from "./note-format-control";
import {
  type KeyboardEvent,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "@/i18n/use-translations";
import { useItemTitles } from "./use-item-titles";
import { inlineArrowStep } from "@/lib/reading-direction";

type Props = {
  item: Item | null;
  slide: number;
  galleryError: string | null;
  tagNames: { id: string; name: string }[];
  collectionNames: string[];
  tagError: string | null;
  collectionError: string | null;
  editing: boolean;
  pendingDelete: boolean;
  mutationBusy: boolean;
  pendingMutation: PendingMutation | null;
  editDraft: string;
  noteFormatDraft: "plain" | "markdown";
  linkNoteDraft: string;
  editTitleDraft: string;
  editImageTitleDraft: string;
  editError: string | null;
  setFirstEditField: (
    node: HTMLTextAreaElement | HTMLInputElement | null,
  ) => void;
  onClose: () => void;
  onSlideChange: (slide: number) => void;
  onAddImages: (files: File[]) => void;
  onReplaceSlide: (file: File) => void;
  onEditDraftChange: (value: string) => void;
  onNoteFormatChange: (format: "plain" | "markdown") => void;
  onLinkNoteChange: (value: string) => void;
  onEditTitleChange: (value: string) => void;
  onEditImageTitleChange: (value: string) => void;
  onEditSaveShortcut: (
    event: KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>,
    save: () => void,
  ) => void;
  onSaveNote: () => void;
  onSaveLink: () => void;
  onSaveImage: () => void;
  onCancelEdit: () => void;
  onAddTag: (name: string) => void;
  onRemoveTag: (tagId: string) => void;
  onAddCollection: (name: string) => void;
  onClearCollection: () => void;
  onBrowseTag: (tagId: string) => void;
  onStartEdit: () => void;
  onStartDelete: () => void;
  tagSuggestions: OrgNameSuggestion[];
  collectionSuggestions: OrgNameSuggestion[];
  pinVisible: boolean;
  pinned: boolean;
  pinError: string | null;
  onTogglePin: () => void;
};

const BTN =
  "border border-border-edge bg-bg-surface px-3 py-1.5 text-sm font-medium text-text-primary transition-transform duration-(--motion-quick) ease-out active:scale-96 disabled:opacity-60";

export function LibraryInspect({
  item,
  slide,
  galleryError,
  tagNames,
  collectionNames,
  tagError,
  collectionError,
  editing,
  pendingDelete,
  mutationBusy,
  pendingMutation,
  editDraft,
  noteFormatDraft,
  linkNoteDraft,
  editTitleDraft,
  editImageTitleDraft,
  editError,
  setFirstEditField,
  onClose,
  onSlideChange,
  onAddImages,
  onReplaceSlide,
  onEditDraftChange,
  onNoteFormatChange,
  onLinkNoteChange,
  onEditTitleChange,
  onEditImageTitleChange,
  onEditSaveShortcut,
  onSaveNote,
  onSaveLink,
  onSaveImage,
  onCancelEdit,
  onAddTag,
  onRemoveTag,
  onAddCollection,
  onClearCollection,
  onBrowseTag,
  onStartEdit,
  onStartDelete,
  tagSuggestions,
  collectionSuggestions,
  pinVisible,
  pinned,
  pinError,
  onTogglePin,
}: Props) {
  const titles = useItemTitles();
  const t = useTranslations("LibraryInspect");
  const reduceMotion = useReducedMotion();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [fetchingPreview, setFetchingPreview] = useState(false);
  const addImageInputRef = useRef<HTMLInputElement>(null);
  const replaceImageInputRef = useRef<HTMLInputElement>(null);
  const [organizerOpen, setOrganizerOpen] = useState(false);
  const [organizerSide, setOrganizerSide] = useState<"left" | "right">("right");

  const onCloseRef = useRef(onClose);
  const onSlideChangeRef = useRef(onSlideChange);
  useEffect(() => {
    onCloseRef.current = onClose;
    onSlideChangeRef.current = onSlideChange;
  }, [onClose, onSlideChange]);

  const imageSlide =
    item?.type === "image"
      ? clampImageSlideIndex(item.assetIds, slide)
      : 0;
  const imageAssetId =
    item?.type === "image" ? (item.assetIds[imageSlide] ?? null) : null;
  const imageSlideCount = item?.type === "image" ? item.assetIds.length : 0;

  const inspectItemId = item?.id;
  useEffect(() => {
    if (!inspectItemId) return;
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    return () => { previous?.focus?.(); };
  }, [inspectItemId]);

  useEffect(() => {
    if (!item || organizerOpen) {
      return;
    }
    const currentItem = item;

    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (
        currentItem.type === "image" &&
        imageSlideCount > 1 &&
        !editing &&
        !pendingDelete
      ) {
        const step = inlineArrowStep(event.key);
        if (step === -1 && imageSlide > 0) {
          event.preventDefault();
          onSlideChangeRef.current(imageSlide - 1);
        }
        if (step === 1 && imageSlide < imageSlideCount - 1) {
          event.preventDefault();
          onSlideChangeRef.current(imageSlide + 1);
        }
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [item, imageSlide, imageSlideCount, editing, pendingDelete, organizerOpen]);

  const open = item !== null;
  const title = item ? titles.listTitle(item) : "";
  const typeLabel = item
    ? item.type === "link"
      ? t("type.link")
      : item.type === "image"
        ? t("type.image")
        : t("type.note")
    : "";

  return (
    <AnimatePresence initial={false} mode="wait">
      {open && item ? (
        <motion.div
          key="inspect-root"
          className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <motion.button
            type="button"
            aria-label={t("closeDetail")}
            className="absolute inset-0 bg-bg-overlay/40"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: uiMotion.slow.exit }}
            transition={uiMotion.slow}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            className="relative z-10 flex max-h-[min(96vh,64rem)] w-full max-w-4xl flex-col overflow-hidden bg-bg-surface shadow-inspect outline-none sm:rounded-2xl"
            // eslint-disable-next-line shadcn/no-inline-styles -- Motion corrects layout-animated corners from the inline radius.
            style={{ borderRadius: 16 }}
            initial={
              reduceMotion ? false : { opacity: 0, scale: 0.97 }
            }
            animate={{ opacity: 1, scale: 1 }}
            exit={{
              opacity: 0,
              scale: reduceMotion ? 1 : 0.97,
              transition: uiMotion.slow.exit,
            }}
            transition={uiMotion.slow}
          >
            <div className="relative shrink-0 bg-bg-media">
              <motion.div
                layoutId={
                  reduceMotion ? undefined : itemMediaLayoutId(item.id)
                }
                // eslint-disable-next-line shadcn/no-inline-styles -- Motion corrects layout-animated corners from the inline radius.
                style={{ borderRadius: 0 }}
                className="overflow-hidden"
                transition={{ type: "spring", duration: 0.3, bounce: 0 }}
              >
                <LibraryItemMedia
                  item={item}
                  variant="inspect"
                  assetId={item.type === "image" ? imageAssetId : undefined}
                />
              </motion.div>
              {item.type === "image" && imageSlideCount > 1 ? (
                <div className="pointer-events-none absolute inset-x-0 bottom-3 flex items-center justify-center gap-3">
                  {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- inspector control on its own surface (border-edge, bg-surface, 1.5 block padding) that no Button variant draws */}
                  <button
                    type="button"
                    className={`${BTN} pointer-events-auto bg-bg-surface/95 backdrop-blur-sm`}
                    disabled={mutationBusy || imageSlide === 0}
                    aria-label={t("previousImage")}
                    onClick={() => onSlideChange(imageSlide - 1)}
                  >
                    {t("previous")}
                  </button>
                  <span className="rounded-md bg-bg-overlay/70 px-2 py-1 text-xs font-medium text-text-on-media">
                    {t("slidePosition", { current: imageSlide + 1, total: imageSlideCount })}
                  </span>
                  {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- inspector control on its own surface (border-edge, bg-surface, 1.5 block padding) that no Button variant draws */}
                  <button
                    type="button"
                    className={`${BTN} pointer-events-auto bg-bg-surface/95 backdrop-blur-sm`}
                    disabled={
                      mutationBusy || imageSlide >= imageSlideCount - 1
                    }
                    aria-label={t("nextImage")}
                    onClick={() => onSlideChange(imageSlide + 1)}
                  >
                    {t("next")}
                  </button>
                </div>
              ) : null}
              {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- inspector control on its own surface (border-edge, bg-surface, 1.5 block padding) that no Button variant draws */}
              <button
                type="button"
                className={`${BTN} absolute end-3 top-3 bg-bg-surface/95 backdrop-blur-sm`}
                onClick={onClose}
              >
                {t("close")}
              </button>
            </div>

            <ScrollArea className="min-h-0 flex-1" viewportClassName="scroll-fade px-5 py-4">
              <h2 id={titleId} className={item.type === "image" && !item.title.trim() ? "sr-only" : "text-balance text-xl font-semibold"}>
                {item.type === "image" && !item.title.trim() ? title : item.type === "link" ? (
                  <a
                    className="text-text-primary underline-offset-2 hover:underline"
                    href={item.url}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {title}
                  </a>
                ) : item.type === "image" && item.sourceUrl ? (
                  <a
                    className="text-text-primary underline-offset-2 hover:underline"
                    href={item.sourceUrl}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {title}
                  </a>
                ) : (
                  title
                )}
              </h2>
              <p className="mt-2">
                <span className="inline-block rounded-full bg-bg-raised px-2 py-0.5 text-xs font-medium text-text-primary">
                  {typeLabel}
                </span>
              </p>
              {!editing && item.type === "note" ? (
                <NoteContent content={item.content} format={item.format === "markdown" ? "markdown" : "plain"} className="mt-4" />
              ) : !editing && item.type === "image" && item.caption ? (
                <NoteContent content={item.caption} format={item.captionFormat === "markdown" ? "markdown" : "plain"} className="mt-4 text-text-primary" />
              ) : !editing ? (
                <p className="mt-2 text-pretty text-sm text-text-secondary">
                  {titles.text(cardSecondaryLine(item))}
                </p>
              ) : null}

              {!editing && item.type === "link" && item.noteContent ? (
                <section aria-label={t("myNote")} className="mt-6 border-t border-border-control pt-5">
                  <h3 className="text-sm font-semibold text-text-primary">{t("myNote")}</h3>
                  <NoteContent content={item.noteContent} format={item.noteFormat === "markdown" ? "markdown" : "plain"} className="mt-3 text-text-primary" />
                </section>
              ) : null}

              {item.type === "note" && editing ? (
                <NoteEditor
                  key={item.id}
                  itemId={item.id}
                  content={editDraft}
                  format={noteFormatDraft}
                  error={editError}
                  busy={mutationBusy}
                  saving={pendingMutation?.op === "save-note" && pendingMutation.id === item.id}
                  setFirstEditField={setFirstEditField}
                  onContentChange={onEditDraftChange}
                  onFormatChange={onNoteFormatChange}
                  onSaveShortcut={onEditSaveShortcut}
                  onSave={onSaveNote}
                  onCancel={onCancelEdit}
                />
              ) : null}
              {item.type === "link" && editing ? (
                <EditLink
                  itemId={item.id}
                  editDraft={editDraft}
                  editTitleDraft={editTitleDraft}
                  linkNoteDraft={linkNoteDraft}
                  noteFormatDraft={noteFormatDraft}
                  editError={editError}
                  mutationBusy={mutationBusy}
                  pendingMutation={pendingMutation}
                  setFirstEditField={setFirstEditField}
                  onEditDraftChange={onEditDraftChange}
                  onEditTitleChange={onEditTitleChange}
                  onLinkNoteChange={onLinkNoteChange}
                  onNoteFormatChange={onNoteFormatChange}
                  onEditSaveShortcut={onEditSaveShortcut}
                  onSaveLink={onSaveLink}
                  onCancelEdit={onCancelEdit}
                />
              ) : null}
              {item.type === "image" && editing ? (
                <EditImage
                  itemId={item.id}
                  sourceFileName={item.sourceFileName}
                  editImageTitleDraft={editImageTitleDraft}
                  onEditImageTitleChange={onEditImageTitleChange}
                  editDraft={editDraft}
                  editTitleDraft={editTitleDraft}
                  editError={editError}
                  mutationBusy={mutationBusy}
                  pendingMutation={pendingMutation}
                  setFirstEditField={setFirstEditField}
                  onEditDraftChange={onEditDraftChange}
                  onEditTitleChange={onEditTitleChange}
                  onEditSaveShortcut={onEditSaveShortcut}
                  onSaveImage={onSaveImage}
                  onCancelEdit={onCancelEdit}
                />
              ) : null}

              {!editing && !pendingDelete ? (
                <>
                  {collectionNames.length > 0 ? (
                    <ul
                      className="mt-3 flex flex-wrap gap-1.5"
                      aria-label={t("collections")}
                    >
                      {collectionNames.map((name) => (
                        <li
                          key={name}
                          className="rounded bg-bg-raised px-1.5 py-0.5 text-xs text-text-secondary"
                        >
                          {name}
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  {tagNames.length > 0 ? (
                    <ItemTagChips
                      className="mt-2 flex flex-wrap gap-1.5"
                      tags={tagNames}
                      mutationBusy={mutationBusy}
                      onBrowseTag={onBrowseTag}
                      onRemoveTag={onRemoveTag}
                    />
                  ) : null}
                  {item.type === "link" && linkCanManualPreviewFetch(item) ? (
                    <div className="mt-3">
                      {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- inspector control on its own surface (border-edge, bg-surface, 1.5 block padding) that no Button variant draws */}
                      <button
                        type="button"
                        className={BTN}
                        disabled={mutationBusy || fetchingPreview}
                        onClick={() => {
                          setFetchingPreview(true);
                          void requestManualPreviewEnrich(item.id, item.url).finally(
                            () => setFetchingPreview(false),
                          );
                        }}
                      >
                        {fetchingPreview ? t("fetching") : t("fetchPreview")}
                      </button>
                    </div>
                  ) : null}

                  {pinVisible ? (
                    <div className="mt-3">
                      {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- inspector control on its own surface (border-edge, bg-surface, 1.5 block padding) that no Button variant draws */}
                      <button
                        className={BTN}
                        type="button"
                        disabled={mutationBusy}
                        onClick={onTogglePin}
                      >
                        {pendingMutation?.op === "pin-item" &&
                        pendingMutation.itemId === item.id
                          ? t("pinning")
                          : pendingMutation?.op === "unpin-item" &&
                              pendingMutation.itemId === item.id
                            ? t("unpinning")
                            : pinned
                              ? t("unpin")
                              : t("pin")}
                      </button>
                      {pinError ? (
                        <p className="mt-2 text-sm text-text-danger" role="alert">
                          {pinError}
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  <Button className="mt-4"
                    disabled={mutationBusy} onClick={() => {
                      setOrganizerSide(document.documentElement.dir === "rtl" ? "left" : "right");
                      setOrganizerOpen(true);
                    }}>
                    <LayersIcon />{t("organize")}
                  </Button>
                  <ItemOrganizerDrawer
                    key={item.id}
                    open={organizerOpen}
                    onOpenChange={setOrganizerOpen}
                    side={organizerSide}
                    itemTitle={titles.actionLabel(item)}
                    tags={tagNames}
                    collections={collectionSuggestions.filter(entry => item.collectionIds.includes(entry.id))}
                    tagSuggestions={tagSuggestions}
                    collectionSuggestions={collectionSuggestions}
                    disabled={mutationBusy}
                    pendingTag={pendingMutation?.op === "assign-tag" && pendingMutation.id === item.id}
                    pendingCollection={pendingMutation?.op === "assign-collection" && pendingMutation.id === item.id}
                    tagError={tagError}
                    collectionError={collectionError}
                    onAddTag={onAddTag}
                    onRemoveTag={onRemoveTag}
                    onMoveToCollection={onAddCollection}
                    onMoveToUnsorted={onClearCollection}
                  />

                  {item.type === "image" && !editing ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <input
                        ref={addImageInputRef}
                        accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
                        className="sr-only"
                        type="file"
                        multiple
                        onChange={(event) => {
                          const list = event.target.files;
                          if (!list || list.length === 0) {
                            return;
                          }
                          onAddImages(Array.from(list));
                          event.target.value = "";
                        }}
                      />
                      <input
                        ref={replaceImageInputRef}
                        accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
                        className="sr-only"
                        type="file"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) {
                            onReplaceSlide(file);
                          }
                          event.target.value = "";
                        }}
                      />
                      {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- inspector control on its own surface (border-edge, bg-surface, 1.5 block padding) that no Button variant draws */}
                      <button
                        type="button"
                        className={BTN}
                        disabled={mutationBusy}
                        onClick={() => addImageInputRef.current?.click()}
                      >
                        {pendingMutation?.op === "append-image" &&
                        pendingMutation.id === item.id
                          ? t("adding")
                          : t("addImages")}
                      </button>
                      {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- inspector control on its own surface (border-edge, bg-surface, 1.5 block padding) that no Button variant draws */}
                      <button
                        type="button"
                        className={BTN}
                        disabled={mutationBusy}
                        onClick={() => replaceImageInputRef.current?.click()}
                      >
                        {pendingMutation?.op === "replace-image-slide" &&
                        pendingMutation.id === item.id
                          ? t("replacing")
                          : t("replaceImage")}
                      </button>
                    </div>
                  ) : null}
                  {galleryError ? (
                    <p className="mt-2 text-sm text-text-danger" role="alert">
                      {galleryError}
                    </p>
                  ) : null}

                  <div className="mt-4 flex flex-wrap gap-2">
                    {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- inspector control on its own surface (border-edge, bg-surface, 1.5 block padding) that no Button variant draws */}
                    <button
                      type="button"
                      className={BTN}
                      disabled={mutationBusy}
                      onClick={onStartEdit}
                    >
                      {t("edit")}
                    </button>
                    <Button
                      variant="danger-ghost"
                      disabled={mutationBusy}
                      onClick={onStartDelete}
                    >
                      <DeleteIcon />{t("moveToTrash")}
                    </Button>
                  </div>
                </>
              ) : null}

            </ScrollArea>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function EditLink({
  itemId,
  editDraft,
  editTitleDraft,
  linkNoteDraft,
  noteFormatDraft,
  editError,
  mutationBusy,
  pendingMutation,
  setFirstEditField,
  onEditDraftChange,
  onEditTitleChange,
  onLinkNoteChange,
  onNoteFormatChange,
  onEditSaveShortcut,
  onSaveLink,
  onCancelEdit,
}: {
  itemId: string;
  editDraft: string;
  editTitleDraft: string;
  linkNoteDraft: string;
  noteFormatDraft: "plain" | "markdown";
  editError: string | null;
  mutationBusy: boolean;
  pendingMutation: PendingMutation | null;
  setFirstEditField: (
    node: HTMLTextAreaElement | HTMLInputElement | null,
  ) => void;
  onEditDraftChange: (value: string) => void;
  onEditTitleChange: (value: string) => void;
  onLinkNoteChange: (value: string) => void;
  onNoteFormatChange: (format: "plain" | "markdown") => void;
  onEditSaveShortcut: (
    event: KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>,
    save: () => void,
  ) => void;
  onSaveLink: () => void;
  onCancelEdit: () => void;
}) {
  const t = useTranslations("LibraryInspect");
  return (
    <div className="mt-3 flex flex-col gap-2">
      <label
        className="text-sm font-medium"
        htmlFor={`inspect-edit-link-url-${itemId}`}
      >
        {t("url")}
      </label>
      <input
        className="rounded-md border border-border-edge bg-bg-surface px-3 py-2 disabled:opacity-60"
        id={`inspect-edit-link-url-${itemId}`}
        ref={setFirstEditField}
        value={editDraft}
        disabled={mutationBusy}
        onChange={(event) => onEditDraftChange(event.target.value)}
        onKeyDown={(event) => onEditSaveShortcut(event, onSaveLink)}
      />
      <label
        className="text-sm font-medium"
        htmlFor={`inspect-edit-link-title-${itemId}`}
      >
        {t("title")}
      </label>
      <input
        className="rounded-md border border-border-edge bg-bg-surface px-3 py-2 disabled:opacity-60"
        id={`inspect-edit-link-title-${itemId}`}
        value={editTitleDraft}
        disabled={mutationBusy}
        onChange={(event) => onEditTitleChange(event.target.value)}
        onKeyDown={(event) => onEditSaveShortcut(event, onSaveLink)}
      />
      <label className="text-sm font-medium" htmlFor={`inspect-edit-link-note-${itemId}`}>
        {t("myNoteOptional")}
      </label>
      <ScrollTextarea
        className="ui-field min-h-40 resize-y px-3 py-2 text-sm"
        id={`inspect-edit-link-note-${itemId}`}
        value={linkNoteDraft}
        disabled={mutationBusy}
        onChange={(event) => onLinkNoteChange(event.target.value)}
        onKeyDown={(event) => onEditSaveShortcut(event, onSaveLink)}
      />
      <NoteFormatControl format={noteFormatDraft} onChange={onNoteFormatChange} disabled={mutationBusy} />
      {noteFormatDraft === "markdown" && linkNoteDraft.trim() ? (
        <section aria-label={t("myNotePreview")} className="rounded-control-md border border-border-control bg-bg-raised p-4">
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-text-secondary">{t("preview")}</p>
          <NoteContent content={linkNoteDraft} format="markdown" />
        </section>
      ) : null}
      {editError ? (
        <p className="text-sm text-text-danger" role="alert">
          {editError}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- a square-padded inspector save action that no Button size draws */}
        <button
          className="bg-action-primary px-3 py-1.5 text-sm font-medium text-text-on-action disabled:opacity-60"
          type="button"
          disabled={mutationBusy}
          onClick={onSaveLink}
        >
          {pendingMutation?.op === "save-link" && pendingMutation.id === itemId
            ? t("saving")
            : t("saveLink")}
        </button>
        {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- inspector control on its own surface (border-edge, bg-surface, 1.5 block padding) that no Button variant draws */}
        <button
          className={BTN}
          type="button"
          disabled={mutationBusy}
          onClick={onCancelEdit}
        >
          {t("cancelEdit")}
        </button>
      </div>
    </div>
  );
}

function EditImage({
  sourceFileName,
  editImageTitleDraft,
  onEditImageTitleChange,
  itemId,
  editDraft,
  editTitleDraft,
  editError,
  mutationBusy,
  pendingMutation,
  setFirstEditField,
  onEditDraftChange,
  onEditTitleChange,
  onEditSaveShortcut,
  onSaveImage,
  onCancelEdit,
}: {
  sourceFileName?: string;
  editImageTitleDraft: string;
  onEditImageTitleChange: (value: string) => void;
  itemId: string;
  editDraft: string;
  editTitleDraft: string;
  editError: string | null;
  mutationBusy: boolean;
  pendingMutation: PendingMutation | null;
  setFirstEditField: (
    node: HTMLTextAreaElement | HTMLInputElement | null,
  ) => void;
  onEditDraftChange: (value: string) => void;
  onEditTitleChange: (value: string) => void;
  onEditSaveShortcut: (
    event: KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>,
    save: () => void,
  ) => void;
  onSaveImage: () => void;
  onCancelEdit: () => void;
}) {
  const t = useTranslations("LibraryInspect");
  return (
    <div className="mt-3 flex flex-col gap-2">
      <label className="text-sm font-medium" htmlFor={`inspect-edit-image-title-${itemId}`}>{t("titleOptional")}</label>
      <input
        className="rounded-md border border-border-edge bg-bg-surface px-3 py-2 disabled:opacity-60"
        id={`inspect-edit-image-title-${itemId}`}
        value={editImageTitleDraft}
        disabled={mutationBusy}
        onChange={(event) => onEditImageTitleChange(event.target.value)}
        onKeyDown={(event) => onEditSaveShortcut(event, onSaveImage)}
      />
      {sourceFileName ? <p className="break-words text-xs text-text-secondary">{t("originalFilename", { name: sourceFileName })}</p> : null}
      <label
        className="text-sm font-medium"
        htmlFor={`inspect-edit-image-caption-${itemId}`}
      >
        {t("caption")}
      </label>
      <ScrollTextarea
        className="min-h-20 rounded-md border border-border-edge bg-bg-surface px-3 py-2 disabled:opacity-60"
        id={`inspect-edit-image-caption-${itemId}`}
        ref={setFirstEditField}
        value={editDraft}
        disabled={mutationBusy}
        onChange={(event) => onEditDraftChange(event.target.value)}
        onKeyDown={(event) => onEditSaveShortcut(event, onSaveImage)}
      />
      <label
        className="text-sm font-medium"
        htmlFor={`inspect-edit-image-source-${itemId}`}
      >
        {t("sourceUrl")}
      </label>
      <input
        className="rounded-md border border-border-edge bg-bg-surface px-3 py-2 disabled:opacity-60"
        id={`inspect-edit-image-source-${itemId}`}
        value={editTitleDraft}
        disabled={mutationBusy}
        onChange={(event) => onEditTitleChange(event.target.value)}
        onKeyDown={(event) => onEditSaveShortcut(event, onSaveImage)}
      />
      {editError ? (
        <p className="text-sm text-text-danger" role="alert">
          {editError}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- a square-padded inspector save action that no Button size draws */}
        <button
          className="bg-action-primary px-3 py-1.5 text-sm font-medium text-text-on-action disabled:opacity-60"
          type="button"
          disabled={mutationBusy}
          onClick={onSaveImage}
        >
          {pendingMutation?.op === "save-image" && pendingMutation.id === itemId
            ? t("saving")
            : t("saveImage")}
        </button>
        {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- inspector control on its own surface (border-edge, bg-surface, 1.5 block padding) that no Button variant draws */}
        <button
          className={BTN}
          type="button"
          disabled={mutationBusy}
          onClick={onCancelEdit}
        >
          {t("cancelEdit")}
        </button>
      </div>
    </div>
  );
}
