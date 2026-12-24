"use client";

import { ArticleReader } from "./article-reader";
import { ScrollPanel } from "@/components/ui/primitives/scroll-panel";

import Link from "next/link";
import { ItemPageLoading } from "./library-loading-content";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/ui/composed/confirm-dialog";
import { useEffect, useRef, useState } from "react";
import { linkCardHost } from "@/domain/card-display";
import { CollectionValidationError, type Collection } from "@/domain/collection";
import { resolveItemCollections, resolveItemTags } from "@/domain/item";
import { ItemConflictError, type ItemText, type NewerItemText } from "@/domain/item-text";
import { LinkValidationError, type LinkItem } from "@/domain/link";
import { linkCoverAssetId } from "@/domain/link-screenshot";
import { TagValidationError, type Tag } from "@/domain/tag";
import { createCollection, listCollections } from "@/persistence/collections";
import {
  assignCollectionToItem,
  clearCollectionOnItem,
  assignTagToItem,
  deleteItem,
  getItem,
  unassignTagFromItem,
  updateLink,
} from "@/persistence/items";
import { createTag, listTags } from "@/persistence/tags";
import { ItemLibraryDetails } from "./item-library-details";
import { ItemOrganizerDrawer } from "./item-organizer-drawer";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { LibraryItemMedia } from "./library-item-media";
import { LinkScreenshotsSection } from "./link-screenshots-section";
import { NoteContent } from "./note-content";
import { LinkItemEditDialog, type LinkDetailsDraft } from "./item-edit-dialog";
import { LinkIcon } from "@/components/ui/primitives/icons";
import { ItemPageHeader } from "./item-page-header";
import { ITEM_DETAILS_POSITION, ITEM_PAGE_GRID, ITEM_PAGE_SCROLL } from "./item-page-styles";
import type { ItemNavigationSnapshot } from "./item-navigation-snapshot";
import { ItemPreviewContentTransition } from "./item-view-transition";
import { buttonClassName } from "@/components/ui/primitives/button";
import { useTranslations } from "@/i18n/use-translations";
import { useItemErrorMessage } from "./item-error-message";
import { useItemTitles } from "./use-item-titles";
import { isolate } from "@/i18n/bidi";

type LoadState =
  | { status: "loading" | "missing" | "error" }
  | { status: "ready"; link: LinkItem; tags: Tag[]; collections: Collection[] };

export function LinkItemPage({ itemId, returnHref, initialSnapshot, onEditorOpenChange }: {
  itemId: string;
  returnHref: string;
  initialSnapshot?: ItemNavigationSnapshot;
  /** Called as the editor opens and closes, so the page around it doesn't swap views under a draft. */
  onEditorOpenChange?: (open: boolean) => void;
}) {
  const titles = useItemTitles();
  const t = useTranslations("LinkItemPage");
  const itemError = useItemErrorMessage();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [itemMutation, setItemMutation] = useState<"save" | "delete" | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [editConflict, setEditConflict] = useState<NewerItemText | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>(() => initialSnapshot?.item.id === itemId && initialSnapshot.item.type === "link"
    ? { status: "ready", link: initialSnapshot.item, tags: initialSnapshot.tags, collections: initialSnapshot.collections }
    : { status: "loading" });
  const [organizerOpen, setOrganizerOpen] = useState(false);
  const [organizerSide, setOrganizerSide] = useState<"left" | "right">("right");
  const [organizeMutation, setOrganizeMutation] = useState<"tag" | "collection" | null>(null);
  const [tagError, setTagError] = useState<string | null>(null);
  const [collectionError, setCollectionError] = useState<string | null>(null);
  const noteHeadingRef = useRef<HTMLHeadingElement>(null);
  const focusNoteAfterCommit = useRef(false);

  // Runs after the screenshots section and its dialog unmount, so their focus cleanup can't override it.
  useEffect(() => {
    if (!focusNoteAfterCommit.current) return;
    focusNoteAfterCommit.current = false;
    noteHeadingRef.current?.focus();
  });

  useEffect(() => {
    if (!editing) return;
    onEditorOpenChange?.(true);
    return () => onEditorOpenChange?.(false);
  }, [editing, onEditorOpenChange]);

  // Reads the link when the page opens, when it may have changed, and when an edit ends. While the editor is open the
  // page stays as it is, so a link trashed elsewhere never takes the draft off screen.
  useEffect(() => {
    if (editing) return;
    let active = true;
    const reload = () => {
      void Promise.all([getItem(itemId), listTags(), listCollections()])
        .then(([item, tags, collections]) => {
          // Another type means the link was saved as a note; the item page swaps views.
          if (active && (!item || item.type === "link")) setState(item ? { status: "ready", link: item, tags, collections } : { status: "missing" });
        })
        .catch(() => {
          if (active) setState({ status: "error" });
        });
    };
    reload();
    window.addEventListener(ITEMS_CHANGED_EVENT, reload);
    return () => {
      active = false;
      window.removeEventListener(ITEMS_CHANGED_EVENT, reload);
    };
  }, [itemId, editing]);

  if (state.status !== "ready") {
    return <LinkPageUnavailable status={state.status} returnHref={returnHref} />;
  }

  const busy = organizeMutation !== null || itemMutation !== null;
  const link = state.link;
  const title = link.title.trim() || link.article?.title || link.previewTitle.trim() || link.url;
  const itemTags = resolveItemTags(link, new Map(state.tags.map((tag) => [tag.id, tag])));
  const itemCollections = resolveItemCollections(link, new Map(state.collections.map((collection) => [collection.id, collection])));

  function applyLinkUpdate(updated: LinkItem, extra?: { tag?: Tag; collection?: Collection }) {
    setState((current) => current.status === "ready" && current.link.id === updated.id ? {
      ...current,
      link: updated,
      tags: extra?.tag && !current.tags.some((tag) => tag.id === extra.tag?.id)
        ? [...current.tags, extra.tag] : current.tags,
      collections: extra?.collection && !current.collections.some((collection) => collection.id === extra.collection?.id)
        ? [...current.collections, extra.collection] : current.collections,
    } : current);
    window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
  }

  async function addTag(name: string) {
    if (busy) return;
    setOrganizeMutation("tag");
    setTagError(null);
    try {
      const tag = await createTag({ name });
      const updated = await assignTagToItem(itemId, tag.id);
      if (updated.type !== "link") throw new Error("Link not found");
      applyLinkUpdate(updated, { tag });
    } catch (error) {
      setTagError(error instanceof TagValidationError ? itemError(error) : t("addTagFailed"));
    } finally {
      setOrganizeMutation(null);
    }
  }

  async function removeTag(tagId: string) {
    if (busy) return;
    setOrganizeMutation("tag");
    setTagError(null);
    try {
      const updated = await unassignTagFromItem(itemId, tagId);
      if (updated.type !== "link") throw new Error("Link not found");
      applyLinkUpdate(updated);
    } catch {
      setTagError(t("removeTagFailed"));
    } finally {
      setOrganizeMutation(null);
    }
  }

  async function moveToUnsorted() {
    if (busy) return;
    setOrganizeMutation("collection");
    setCollectionError(null);
    try {
      const updated = await clearCollectionOnItem(itemId);
      if (updated.type !== "link") throw new Error("Item not found");
      applyLinkUpdate(updated);
    } catch {
      setCollectionError(t("moveToUnsortedFailed"));
    } finally {
      setOrganizeMutation(null);
    }
  }

  async function moveToCollection(name: string) {
    if (busy) return;
    setOrganizeMutation("collection");
    setCollectionError(null);
    try {
      const collection = await createCollection({ name });
      const updated = await assignCollectionToItem(itemId, collection.id);
      if (updated.type !== "link") throw new Error("Link not found");
      applyLinkUpdate(updated, { collection });
    } catch (error) {
      setCollectionError(error instanceof CollectionValidationError ? itemError(error) : t("moveFailed"));
    } finally {
      setOrganizeMutation(null);
    }
  }

  async function saveDetails(draft: LinkDetailsDraft, base: ItemText) {
    if (busy) return;
    setItemMutation("save");
    setEditError(null);
    setEditConflict(null);
    try {
      const updated = await updateLink(itemId, draft, base);
      setEditing(false);
      // Without a URL the link became a note; the event lets the item page swap views.
      if (updated.type === "link") applyLinkUpdate(updated);
      else window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch (error) {
      if (error instanceof ItemConflictError) setEditConflict(error.newer);
      else setEditError(error instanceof LinkValidationError ? error.message : t("saveFailed"));
    } finally {
      setItemMutation(null);
    }
  }

  async function confirmDelete() {
    if (busy) return;
    setItemMutation("delete");
    setDeleteError(null);
    try {
      await deleteItem(itemId);
      router.push(returnHref);
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch {
      setDeleteError(t("trashFailed"));
    } finally {
      setItemMutation(null);
    }
  }

  return (
    <div className={`${initialSnapshot ? "" : "item-startup-content"} flex h-full min-h-0 flex-col overflow-hidden bg-bg-canvas text-text-primary`}>
      <ItemPageHeader returnHref={returnHref} title={title} sourceUrl={link.url} />

      <ScrollPanel role="main" className="min-h-0 flex-1" viewportClassName={ITEM_PAGE_SCROLL} viewportProps={{ "data-testid": "item-page-scroll" }}>
        <div className={ITEM_PAGE_GRID}>
          <ItemPreviewContentTransition itemId={itemId}>
          <div className="row-start-1 min-w-0 lg:col-start-1 lg:mx-auto lg:w-full lg:max-w-5xl">
            {!link.article ? <div className="overflow-hidden rounded-panel border border-border-control bg-bg-surface">
              {linkCoverAssetId(link) ? <LibraryItemMedia item={link} variant="card" className="max-h-96 w-full" /> : null}
              <div className="px-5 pb-6 pt-5 sm:px-7">
                <div className="flex min-w-0 items-center gap-2 text-sm text-text-secondary"><LinkIcon className="size-4" />{linkCardHost(link)}</div>
                <h1 className="mt-3 break-words text-2xl font-semibold leading-tight tracking-tight sm:text-3xl" dir="auto">{title}</h1>
                {link.previewDescription ? <p className="mt-3 text-sm leading-relaxed text-text-secondary">{link.previewDescription}</p> : null}
                <a href={link.url} target="_blank" rel="noopener noreferrer" className="mt-4 block break-all text-sm text-text-secondary underline underline-offset-2 hover:text-text-primary">{link.url}</a>
              </div>
            </div> : null}

            <ArticleReader key={`${link.id}:${link.url}`} link={link} disabled={busy} onSaved={applyLinkUpdate} />

            <LinkScreenshotsSection link={link} disabled={busy} onUpdated={applyLinkUpdate} onEmptied={() => { focusNoteAfterCommit.current = true; }}
              className={`mt-10 border-t border-border-control pt-7 ${link.article ? "mx-auto max-w-184 px-2 sm:px-7" : ""}`} />

            <section aria-labelledby="personal-note-heading" className={`mt-10 border-t border-border-control pt-7 ${link.article ? "mx-auto max-w-184 px-2 sm:px-7" : ""}`}>
              <h2 id="personal-note-heading" ref={noteHeadingRef} tabIndex={-1} className="text-xl font-semibold outline-none">{t("myNote")}</h2>
              {link.noteContent?.trim() ? (
                <article className="mt-6"><NoteContent content={link.noteContent} format={link.noteFormat === "markdown" ? "markdown" : "plain"} headingStart={2} /></article>
              ) : (
                <p className="mt-5 text-sm text-text-secondary">{t("noNote")}</p>
              )}
            </section>
          </div>
          </ItemPreviewContentTransition>

          <ItemLibraryDetails
            label={t("details")}
            summary={{ label: t("notes"), value: link.noteContent?.trim() ? t("notesAdded") : t("notesNone") }}
            collections={itemCollections}
            tags={itemTags}
            createdAt={link.createdAt}
            updatedAt={link.updatedAt}
            className={`${ITEM_DETAILS_POSITION} max-lg:row-start-2`}
            disabled={busy}
            deleteLabel={t("moveToTrash")}
            onEdit={() => {
              setEditError(null);
              setEditConflict(null);
              setEditing(true);
            }}
            onOrganize={() => {
              setTagError(null);
              setCollectionError(null);
              setOrganizerSide(document.documentElement.dir === "rtl" ? "left" : "right");
              setOrganizerOpen(true);
            }}
            onDelete={() => {
              setDeleteError(null);
              setDeleteOpen(true);
            }}
          />
        </div>
      </ScrollPanel>

      {editing ? <LinkItemEditDialog item={link} open busy={busy} error={editError} conflict={editConflict} onSave={(draft, base) => void saveDetails(draft, base)} onOpenChange={setEditing} /> : null}
      <ConfirmDialog open={deleteOpen} title={t("trashTitle")} description={t("trashDescription", { label: isolate(titles.actionLabel(link)) })} confirmLabel={t("trashConfirm")} pendingLabel={t("trashPending")} busy={itemMutation === "delete"} error={deleteError} onConfirm={() => void confirmDelete()} onOpenChange={(open) => {
        setDeleteOpen(open);
        if (!open) setDeleteError(null);
      }} />
      <ItemOrganizerDrawer
        open={organizerOpen}
        onOpenChange={setOrganizerOpen}
        side={organizerSide}
        itemTitle={titles.actionLabel(link)}
        tags={itemTags}
        collections={itemCollections}
        tagSuggestions={state.tags.filter((tag) => !link.tagIds.includes(tag.id))}
        collectionSuggestions={state.collections.filter((collection) => !link.collectionIds.includes(collection.id))}
        disabled={busy}
        pendingTag={organizeMutation === "tag"}
        pendingCollection={organizeMutation === "collection"}
        tagError={tagError}
        collectionError={collectionError}
        onAddTag={(name) => void addTag(name)}
        onRemoveTag={(tagId) => void removeTag(tagId)}
        onMoveToCollection={(name) => void moveToCollection(name)}
        onMoveToUnsorted={() => void moveToUnsorted()}
      />
    </div>
  );
}

function LinkPageUnavailable({ status, returnHref }: { status: "loading" | "missing" | "error"; returnHref: string }) {
  const t = useTranslations("LinkItemPage");
  if (status === "loading") return <ItemPageLoading returnHref={returnHref} />;
  const message = status === "missing" ? t("notFound") : t("loadFailed");
  return <main className="grid min-h-dvh place-items-center bg-bg-canvas p-5">
    <div className="text-center">
      <p className="text-text-secondary">{message}</p>
      <Link href={returnHref} className={buttonClassName({ size: "lg", className: "mt-5" })}>{t("returnToLibrary")}</Link>
    </div>
  </main>;
}
