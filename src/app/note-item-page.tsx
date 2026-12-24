"use client";

import { ScrollPanel } from "@/components/ui/primitives/scroll-panel";
import { ItemPreviewContentTransition } from "./item-view-transition";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ImageValidationError } from "@/domain/image";
import { CollectionValidationError, type Collection } from "@/domain/collection";
import { resolveItemCollections, resolveItemTags, type Item } from "@/domain/item";
import { TagValidationError, type Tag } from "@/domain/tag";
import {
  NoteConflictError,
  NoteImageMissingError,
  NoteValidationError,
  reapplyNoteTaskToggle,
  type NoteItem,
  type NoteText,
} from "@/domain/note";
import { ConfirmDialog } from "@/components/ui/composed/confirm-dialog";
import { createCollection, listCollections } from "@/persistence/collections";
import {
  assignCollectionToItem,
  clearCollectionOnItem,
  assignTagToItem,
  deleteItem,
  getItem,
  unassignTagFromItem,
  saveNoteWithImages,
} from "@/persistence/items";
import { createTag, listTags } from "@/persistence/tags";
import { ItemLibraryDetails } from "./item-library-details";
import { ItemOrganizerDrawer } from "./item-organizer-drawer";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { NoteContent } from "./note-content";
import { NoteItemEditDialog, type NoteDetailsDraft } from "./item-edit-dialog";
import { PlusIcon } from "@/components/ui/primitives/icons";
import { ItemPageHeader } from "./item-page-header";
import { ItemPageLoading } from "./library-loading-content";
import { ITEM_DETAILS_POSITION, ITEM_PAGE_GRID, ITEM_PAGE_SCROLL } from "./item-page-styles";

import type { ItemNavigationSnapshot } from "./item-navigation-snapshot";
import { Button, buttonClassName } from "@/components/ui/primitives/button";
import { useTranslations } from "@/i18n/use-translations";
import { useItemErrorMessage } from "./item-error-message";
import { useItemTitles } from "./use-item-titles";
import { isolate } from "@/i18n/bidi";

type LoadState =
  | { status: "loading" | "missing" | "error" }
  | { status: "ready"; note: NoteItem; tags: Tag[]; collections: Collection[] };

/** The state after reading the note again; the same object when nothing changed, so the page doesn't render again. */
function afterReload(current: LoadState, item: Item | null, tags: Tag[], collections: Collection[]): LoadState {
  // Another type means the note became a link again; the item page swaps views.
  if (item && item.type !== "note" && current.status === "ready") return current;
  if (item?.type !== "note") return { status: "missing" };
  const next: LoadState = { status: "ready", note: item, tags, collections };
  return JSON.stringify(next) === JSON.stringify(current) ? current : next;
}

export function NoteItemPage({
  itemId,
  returnHref,
  initialSnapshot,
  onEditorOpenChange,
}: {
  itemId: string;
  returnHref: string;
  initialSnapshot?: ItemNavigationSnapshot;
  /** Called as the editor opens and closes, so the page around it doesn't swap views under a draft. */
  onEditorOpenChange?: (open: boolean) => void;
}) {
  const titles = useItemTitles();
  const t = useTranslations("NoteItemPage");
  const itemError = useItemErrorMessage();
  const router = useRouter();
  const [state, setState] = useState<LoadState>(() => initialSnapshot?.item.id === itemId && initialSnapshot.item.type === "note"
    ? { status: "ready", note: initialSnapshot.item, tags: initialSnapshot.tags, collections: initialSnapshot.collections }
    : { status: "loading" });
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editConflict, setEditConflict] = useState<NoteItem | null>(null);
  const [missingImageId, setMissingImageId] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [organizerOpen, setOrganizerOpen] = useState(false);
  const [organizerSide, setOrganizerSide] = useState<"left" | "right">("right");
  const [organizeMutation, setOrganizeMutation] = useState<
    "tag" | "collection" | null
  >(null);
  const organizeBusy = organizeMutation !== null;
  const [tagError, setTagError] = useState<string | null>(null);
  const [collectionError, setCollectionError] = useState<string | null>(null);
  const [taskError, setTaskError] = useState<string | null>(null);
  const taskSaves = useRef(Promise.resolve());
  const pendingTasks = useRef(0);
  // Only the answer to the latest read counts; a tick moves this on too, so an older read can't undo it.
  const latestRead = useRef(0);
  const trashedHere = useRef(false);
  const [reloadRequest, setReloadRequest] = useState(0);

  useEffect(() => {
    if (!editing) return;
    onEditorOpenChange?.(true);
    return () => onEditorOpenChange?.(false);
  }, [editing, onEditorOpenChange]);

  // Reads the note when the page opens, when it may have changed elsewhere, and when an edit ends. While the
  // editor is open the page underneath stays as it is, so the draft is never reset or taken off screen.
  useEffect(() => {
    if (editing || saving) return;
    let active = true;
    trashedHere.current = false;
    const reload = () => {
      if (pendingTasks.current > 0 || trashedHere.current) return;
      const read = ++latestRead.current;
      const isCurrent = () => active && read === latestRead.current && !trashedHere.current;
      void Promise.all([getItem(itemId), listTags(), listCollections()])
        .then(([item, tags, collections]) => {
          if (isCurrent()) setState((current) => afterReload(current, item, tags, collections));
        })
        .catch(() => {
          if (isCurrent()) setState((current) => current.status === "ready" ? current : { status: "error" });
        });
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") reload();
    };
    reload();
    window.addEventListener(ITEMS_CHANGED_EVENT, reload);
    window.addEventListener("focus", reload);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      window.removeEventListener(ITEMS_CHANGED_EVENT, reload);
      window.removeEventListener("focus", reload);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [itemId, editing, saving, reloadRequest]);

  if (state.status === "loading") return <ItemPageLoading returnHref={returnHref} />;
  if (state.status !== "ready") {
    const message =
      state.status === "missing"
          ? t("notFound")
          : t("loadFailed");
    return (
      <main className="grid min-h-dvh place-items-center bg-bg-canvas p-5">
        <div className="text-center">
          <p className="text-text-secondary">{message}</p>
          <Link
            href={returnHref}
            className={buttonClassName({ size: "lg", className: "mt-5" })}
          >
            {t("returnToLibrary")}
          </Link>
        </div>
      </main>
    );
  }

  const note = state.note;
  const title = note.title.trim() || t("untitled");
  const itemTags = resolveItemTags(
    note,
    new Map(state.tags.map((tag) => [tag.id, tag])),
  );
  const itemCollections = resolveItemCollections(
    note,
    new Map(state.collections.map((collection) => [collection.id, collection])),
  );

  function applyNoteUpdate(updated: NoteItem) {
    setState((current) =>
      current.status === "ready" && current.note.id === updated.id ? { ...current, note: updated } : current,
    );
    window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
  }

  function beginEdit() {
    setEditError(null);
    setEditConflict(null);
    setMissingImageId(null);
    setEditing(true);
  }

  async function save(draft: NoteDetailsDraft) {
    if (saving || state.status !== "ready") return;
    setSaving(true);
    setEditError(null);
    setEditConflict(null);
    setMissingImageId(null);
    try {
      // The draft already includes ticks made just before the editor opened.
      await taskSaves.current;
      const updated = await saveNoteWithImages(itemId, { content: draft.content, format: draft.format }, draft.images ?? [], draft.base);
      applyNoteUpdate(updated);
      setEditing(false);
    } catch (error) {
      if (error instanceof NoteConflictError) {
        setEditConflict(error.stored);
        return;
      }
      if (error instanceof NoteImageMissingError) {
        setMissingImageId(error.assetId);
        return;
      }
      setEditError(
        error instanceof ImageValidationError
          ? itemError(error)
          : error instanceof NoteValidationError
            ? error.message
            : t("saveFailed"),
      );
    } finally {
      setSaving(false);
    }
  }

  // Saves one tick. When the stored text is newer than the text that was ticked, only the tick moves onto it.
  async function saveTask(ticked: NoteText, content: string): Promise<NoteItem> {
    let expected = ticked;
    let next = content;
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await saveNoteWithImages(itemId, { content: next }, [], expected);
      } catch (error) {
        if (!(error instanceof NoteConflictError) || attempt === 3) throw error;
        const moved = reapplyNoteTaskToggle(ticked.content, content, error.stored.content);
        if (moved === null) throw error;
        if (moved === error.stored.content) return error.stored;
        next = moved;
        expected = error.stored;
      }
    }
  }

  // A checklist click shows at once and saves in order behind any earlier click, so quick clicks all land.
  function toggleTask(content: string) {
    if (editing || saving || deleting) return;
    setTaskError(null);
    const ticked = { content: note.content, format: note.format };
    pendingTasks.current += 1;
    latestRead.current += 1;
    setState((current) => current.status === "ready" ? { ...current, note: { ...current.note, content } } : current);
    taskSaves.current = taskSaves.current.then(async () => {
      try {
        const updated = await saveTask(ticked, content);
        pendingTasks.current -= 1;
        // Later ticks are on screen but not in this text yet; the last one brings the stored text.
        if (pendingTasks.current === 0) setState((current) => current.status === "ready" && current.note.id === updated.id ? { ...current, note: updated } : current);
        window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
      } catch (error) {
        pendingTasks.current -= 1;
        setTaskError(error instanceof NoteConflictError ? t("checklistChanged") : t("checklistFailed"));
        setReloadRequest((request) => request + 1);
      }
    });
  }

  async function addTag(name: string) {
    if (organizeBusy) return;
    setOrganizeMutation("tag");
    setTagError(null);
    try {
      const tag = await createTag({ name });
      const updated = await assignTagToItem(itemId, tag.id);
      if (updated.type !== "note") throw new Error("Note not found");
      setState((current) =>
        current.status === "ready"
          ? {
              ...current,
              note: updated,
              tags: current.tags.some((entry) => entry.id === tag.id)
                ? current.tags
                : [...current.tags, tag],
            }
          : current,
      );
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch (error) {
      setTagError(
        error instanceof TagValidationError
          ? itemError(error)
          : t("addTagFailed"),
      );
    } finally {
      setOrganizeMutation(null);
    }
  }

  async function removeTag(tagId: string) {
    if (organizeBusy) return;
    setOrganizeMutation("tag");
    setTagError(null);
    try {
      const updated = await unassignTagFromItem(itemId, tagId);
      if (updated.type !== "note") throw new Error("Note not found");
      applyNoteUpdate(updated);
    } catch {
      setTagError(t("removeTagFailed"));
    } finally {
      setOrganizeMutation(null);
    }
  }

  async function moveToUnsorted() {
    if (organizeBusy) return;
    setOrganizeMutation("collection");
    setCollectionError(null);
    try {
      const updated = await clearCollectionOnItem(itemId);
      if (updated.type !== "note") throw new Error("Item not found");
      applyNoteUpdate(updated);
    } catch {
      setCollectionError(t("moveToUnsortedFailed"));
    } finally {
      setOrganizeMutation(null);
    }
  }

  async function moveToCollection(name: string) {
    if (organizeBusy) return;
    setOrganizeMutation("collection");
    setCollectionError(null);
    try {
      const collection = await createCollection({ name });
      const updated = await assignCollectionToItem(itemId, collection.id);
      if (updated.type !== "note") throw new Error("Note not found");
      setState((current) =>
        current.status === "ready"
          ? {
              ...current,
              note: updated,
              collections: current.collections.some(
                (entry) => entry.id === collection.id,
              )
                ? current.collections
                : [...current.collections, collection],
            }
          : current,
      );
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch (error) {
      setCollectionError(
        error instanceof CollectionValidationError
          ? itemError(error)
          : t("moveFailed"),
      );
    } finally {
      setOrganizeMutation(null);
    }
  }

  async function confirmDelete() {
    if (deleting) return;
    setDeleting(true);
    setDeleteError(null);
    // The page leaves for the library next; a reload would show "Note not found" on the way.
    trashedHere.current = true;
    try {
      await deleteItem(itemId);
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
      router.push(returnHref);
    } catch {
      trashedHere.current = false;
      setDeleteError(t("trashFailed"));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className={`${initialSnapshot ? "" : "item-startup-content"} flex h-full min-h-0 flex-col overflow-hidden bg-bg-canvas text-text-primary`}>
      <ItemPageHeader returnHref={returnHref} title={title} titleAsHeading />

      <ScrollPanel role="main" className="min-h-0 flex-1" viewportClassName={ITEM_PAGE_SCROLL} viewportProps={{ "data-testid": "item-page-scroll" }}>
        <div className={ITEM_PAGE_GRID}>
          <div className="row-start-2 min-w-0 lg:col-start-1 lg:row-start-1 lg:mx-auto lg:w-full lg:max-w-4xl lg:pt-6">
            <article className="min-w-0">
              <ItemPreviewContentTransition itemId={itemId}>
              <NoteContent content={note.content} format={note.format === "markdown" ? "markdown" : "plain"} headingStart={2} onTaskToggle={toggleTask} />
              </ItemPreviewContentTransition>
              {taskError ? <p role="alert" className="mt-4 text-sm text-text-danger">{taskError}</p> : null}
            </article>
          </div>

          <ItemLibraryDetails
            label={t("details")}
            summary={{ label: t("format"), value: note.format === "markdown" ? t("markdown") : t("plainText") }}
            collections={itemCollections}
            tags={itemTags}
            createdAt={note.createdAt}
            updatedAt={note.updatedAt}
            className={ITEM_DETAILS_POSITION}
            disabled={saving || deleting || organizeBusy}
            editLabel={t("edit")}
            deleteLabel={t("moveToTrash")}
            onEdit={beginEdit}
            onOrganize={() => {
              setTagError(null);
              setCollectionError(null);
              setOrganizerSide(document.documentElement.dir === "rtl" ? "left" : "right");
              setOrganizerOpen(true);
            }}
            onDelete={() => setDeleteOpen(true)}
            mediaAction={
              <Button className="min-w-0" disabled={saving || deleting || organizeBusy} onClick={beginEdit}>
                <PlusIcon />{t("addImage")}
              </Button>
            }
          />
        </div>
      </ScrollPanel>

      {editing ? <NoteItemEditDialog
        key={itemId} item={note} open busy={saving} error={editError} conflict={editConflict} missingImageId={missingImageId}
        onSave={(draft) => void save(draft)}
        onOpenChange={(open) => { if (!open) setEditing(false); }}
      /> : null}

      <ItemOrganizerDrawer
        open={organizerOpen}
        onOpenChange={setOrganizerOpen}
        side={organizerSide}
        itemTitle={titles.actionLabel(note)}
        tags={itemTags}
        collections={itemCollections}
        tagSuggestions={state.tags.filter((tag) => !note.tagIds.includes(tag.id))}
        collectionSuggestions={state.collections.filter(
          (collection) => !note.collectionIds.includes(collection.id),
        )}
        disabled={organizeBusy}
        pendingTag={organizeMutation === "tag"}
        pendingCollection={organizeMutation === "collection"}
        tagError={tagError}
        collectionError={collectionError}
        onAddTag={(name) => void addTag(name)}
        onRemoveTag={(tagId) => void removeTag(tagId)}
        onMoveToCollection={(name) => void moveToCollection(name)}
        onMoveToUnsorted={() => void moveToUnsorted()}
      />

      <ConfirmDialog
        open={deleteOpen}
        title={t("trashTitle")}
        description={t("trashDescription", { label: isolate(titles.actionLabel(note)) })}
        confirmLabel={t("trashConfirm")}
        pendingLabel={t("trashPending")}
        busy={deleting}
        error={deleteError}
        onConfirm={() => void confirmDelete()}
        onOpenChange={(open) => {
          setDeleteOpen(open);
          if (!open) setDeleteError(null);
        }}
      />
    </div>
  );
}
