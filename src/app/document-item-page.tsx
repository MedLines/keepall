"use client";

import { ScrollPanel } from "@/components/ui/primitives/scroll-panel";
import { useTranslations } from "@/i18n/use-translations";
import { useItemErrorMessage } from "./item-error-message";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { documentMimeType, DocumentValidationError, type DocumentItem } from "@/domain/document";
import { ItemConflictError, type NewerItemText } from "@/domain/item-text";
import type { Collection } from "@/domain/collection";
import type { Tag } from "@/domain/tag";
import { resolveItemCollections, resolveItemTags, type Item } from "@/domain/item";
import { createCollection, listCollections } from "@/persistence/collections";
import { createTag, listTags } from "@/persistence/tags";
import { assignCollectionToItem, assignTagToItem, clearCollectionOnItem, deleteItem, getItem, unassignTagFromItem } from "@/persistence/items";
import { getDocumentOriginal, updateDocument } from "@/persistence/documents";
import { ConfirmDialog } from "@/components/ui/composed/confirm-dialog";
import { DocumentContent } from "./document-content";
import { DocumentItemEditDialog } from "./item-edit-dialog";
import { ItemLibraryDetails } from "./item-library-details";
import { ItemOrganizerDrawer } from "./item-organizer-drawer";
import { ItemPageHeader } from "./item-page-header";
import { ItemPageLoading } from "./library-loading-content";
import { ITEM_DETAILS_POSITION, ITEM_PAGE_GRID, ITEM_PAGE_SCROLL } from "./item-page-styles";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { NoteContent } from "./note-content";
import { DownloadIcon } from "@/components/ui/primitives/icons";
import type { ItemNavigationSnapshot } from "./item-navigation-snapshot";
import { ItemViewTransition } from "./item-view-transition";
import { Button, buttonClassName } from "@/components/ui/primitives/button";
import { isolate } from "@/i18n/bidi";

type State = { itemId: string } & (
  | { status: "loading" | "missing" | "error" }
  | { status: "ready"; item: DocumentItem; tags: Tag[]; collections: Collection[] }
);

/** The state after reading the document again; the same object when nothing changed, so the page doesn't render again. */
function afterRead(shown: State, next: State): State {
  return JSON.stringify(shown) === JSON.stringify(next) ? shown : next;
}

export function DocumentItemPage({ itemId, returnHref, initialSnapshot }: { itemId: string; returnHref: string; initialSnapshot?: ItemNavigationSnapshot }) {
  const t = useTranslations("DocumentItemPage");
  const itemError = useItemErrorMessage();
  const router = useRouter();
  const [state, setState] = useState<State>(() => initialSnapshot?.item.id === itemId && initialSnapshot.item.type === "document"
    ? { itemId, status: "ready", item: initialSnapshot.item, tags: initialSnapshot.tags, collections: initialSnapshot.collections }
    : { itemId, status: "loading" });
  const [editing, setEditing] = useState(false);
  const [organizerOpen, setOrganizerOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [operation, setOperation] = useState<"save" | "tag" | "collection" | "delete" | "download" | null>(null);
  const operationRef = useRef(false);
  const [error, setError] = useState<{ kind: NonNullable<typeof operation>; message: string } | null>(null);
  const [editConflict, setEditConflict] = useState<NewerItemText | null>(null);
  const [organizerSide, setOrganizerSide] = useState<"left" | "right">("right");

  // Reads the document when the page opens, when it may have changed elsewhere, and when an edit ends. An editor
  // opened on a replaced file couldn't load its text.
  useEffect(() => {
    if (editing) return;
    let latest = 0;
    const read = (again: boolean) => {
      const current = ++latest;
      // This page's own change puts its result on screen itself, or leaves for the library.
      const isCurrent = () => current === latest && !(again && operationRef.current);
      void Promise.all([getItem(itemId), listTags(), listCollections()]).then(([item, tags, collections]) => {
        if (isCurrent()) setState((shown) => afterRead(shown, item?.type === "document" ? { itemId, status: "ready", item, tags, collections } : { itemId, status: "missing" }));
      }).catch(() => { if (isCurrent()) setState((shown) => again && shown.status === "ready" ? shown : { itemId, status: "error" }); });
    };
    const readAgain = () => { if (!operationRef.current) read(true); };
    read(false);
    window.addEventListener(ITEMS_CHANGED_EVENT, readAgain);
    window.addEventListener("focus", readAgain);
    return () => {
      latest += 1;
      window.removeEventListener(ITEMS_CHANGED_EVENT, readAgain);
      window.removeEventListener("focus", readAgain);
    };
  }, [itemId, editing]);

  function applyItem(item: Item) {
    if (item.type !== "document") throw new Error("Document not found");
    setState((current) => current.status === "ready" && current.itemId === item.id ? { ...current, item } : current);
    window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
  }

  async function mutate(kind: NonNullable<typeof operation>, task: () => Promise<void>) {
    if (operationRef.current) return;
    operationRef.current = true;
    setOperation(kind);
    setError(null);
    setEditConflict(null);
    try { await task(); }
    catch (caught) {
      if (caught instanceof ItemConflictError) setEditConflict(caught.newer);
      else setError({ kind, message: caught instanceof DocumentValidationError ? itemError(caught) : kind === "download" ? t("downloadFailed") : t("saveFailed") });
    }
    finally { operationRef.current = false; setOperation(null); }
  }

  function organize(kind: "tag" | "collection", task: () => Promise<Item>) {
    void mutate(kind, async () => {
      applyItem(await task());
      const [tags, collections] = await Promise.all([listTags(), listCollections()]);
      setState((current) => current.status === "ready" ? { ...current, tags, collections } : current);
    });
  }

  function openEditor() {
    setError(null);
    setEditConflict(null);
    setEditing(true);
  }

  function downloadOriginal(item: DocumentItem) {
    void mutate("download", async () => {
      const original = await getDocumentOriginal(item.id);
      if (!original) throw new Error("Missing original");
      const blob = new Blob([new Uint8Array(original.bytes)], { type: documentMimeType(item.format) });
      const url = URL.createObjectURL(blob);
      try {
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = item.sourceFileName;
        anchor.click();
      } finally { window.setTimeout(() => URL.revokeObjectURL(url), 0); }
    });
  }

  if (state.itemId !== itemId || state.status === "loading") return <ItemPageLoading returnHref={returnHref} />;
  if (state.status !== "ready") return <main className="grid min-h-dvh place-items-center bg-bg-canvas p-5">
    <div className="text-center"><p className="text-text-secondary">{state.status === "missing" ? t("notFound") : t("loadFailed")}</p>
      <Link href={returnHref} className={buttonClassName({ size: "lg", className: "mt-5" })}>{t("returnToLibrary")}</Link>
    </div>
  </main>;

  const { item, tags, collections } = state;
  const itemTags = resolveItemTags(item, new Map(tags.map((tag) => [tag.id, tag])));
  const itemCollections = resolveItemCollections(item, new Map(collections.map((collection) => [collection.id, collection])));
  const busy = operation !== null;
  return <div className={`${initialSnapshot ? "" : "item-startup-content"} flex h-full min-h-0 flex-col overflow-hidden bg-bg-canvas text-text-primary`}>
    <ItemPageHeader returnHref={returnHref} title={item.title} titleAsHeading />
    <ScrollPanel role="main" className="min-h-0 flex-1" viewportClassName={`${ITEM_PAGE_SCROLL} scroll-fade scroll-fade-6 [--scroll-fade-t-size:0px] [--scroll-fade-edge-opacity:0.5]`} viewportProps={{ "data-document-scroll": "", "data-testid": "item-page-scroll" }}>
      <div className={ITEM_PAGE_GRID}>
        <div className={`row-start-2 min-w-0 lg:col-start-1 lg:row-start-1 lg:mx-auto lg:w-full lg:max-w-4xl ${item.format === "pdf" ? "" : "lg:pt-6"}`}>
          <ItemViewTransition itemId={item.id} assetId={item.assetId} kind="document" source={false}>
            <article aria-label={t("documentContent")}><DocumentContent key={`${item.id}:${item.assetId}`} item={item} initialPreview={initialSnapshot?.item.type === "document" && initialSnapshot.item.assetId === item.assetId ? initialSnapshot.documentPreview : undefined} /></article>
          </ItemViewTransition>
          <section aria-label={t("personalNote")} className="mt-9 border-t border-border-control pt-8">
            <h2 className="mb-4 text-lg font-semibold">{t("myNote")}</h2>
            {item.noteContent ? <NoteContent content={item.noteContent} format={item.noteFormat ?? "plain"} /> : <Button size="lg" disabled={busy} onClick={openEditor}>{t("addNote")}</Button>}
          </section>
        </div>
        <ItemLibraryDetails label={t("details")} summary={{ label: t("format"), value: t(`formatName.${item.format}`) }}
          collections={itemCollections} tags={itemTags} createdAt={item.createdAt} updatedAt={item.updatedAt} sourceFileName={item.sourceFileName}
          className={ITEM_DETAILS_POSITION} disabled={busy} editLabel={t("edit")} deleteLabel={t("moveToTrash")}
          onEdit={openEditor} onOrganize={() => { setError(null); setOrganizerSide(document.documentElement.dir === "rtl" ? "left" : "right"); setOrganizerOpen(true); }} onDelete={() => { setError(null); setDeleteOpen(true); }}
          controls={<>
            <Button className="min-w-0" disabled={busy} onClick={() => downloadOriginal(item)}><DownloadIcon />{operation === "download" ? t("downloading") : t("download")}</Button>
            {error && !editing && !organizerOpen && !deleteOpen ? <p role="alert" className="text-sm text-text-danger">{error.message}</p> : null}
          </>}
        />
      </div>
    </ScrollPanel>
    {editing ? <DocumentItemEditDialog key={item.id} item={item} open busy={busy} error={error?.message ?? null} conflict={editConflict} onOpenChange={setEditing}
      onSave={(draft, base) => void mutate("save", async () => { applyItem(await updateDocument(item.id, draft, base)); setEditing(false); })} /> : null}
    <ItemOrganizerDrawer open={organizerOpen} onOpenChange={setOrganizerOpen} side={organizerSide} itemTitle={item.title}
      tags={itemTags} collections={itemCollections} tagSuggestions={tags.filter((tag) => !item.tagIds.includes(tag.id))}
      collectionSuggestions={collections.filter((collection) => !item.collectionIds.includes(collection.id))}
      disabled={busy} pendingTag={operation === "tag"} pendingCollection={operation === "collection"} tagError={error?.kind === "tag" ? error.message : null} collectionError={error?.kind === "collection" ? error.message : null}
      onAddTag={(name) => organize("tag", async () => assignTagToItem(item.id, (await createTag({ name })).id))}
      onRemoveTag={(id) => organize("tag", () => unassignTagFromItem(item.id, id))}
      onMoveToCollection={(name) => organize("collection", async () => assignCollectionToItem(item.id, (await createCollection({ name })).id))}
      onMoveToUnsorted={() => organize("collection", () => clearCollectionOnItem(item.id))}
    />
    <ConfirmDialog open={deleteOpen} onOpenChange={setDeleteOpen} title={t("deleteTitle")} description={t("deleteDescription", { title: isolate(item.title) })}
      confirmLabel={t("deleteConfirm")} pendingLabel={t("deletePending")} busy={busy} error={error?.message ?? null}
      onConfirm={() => void mutate("delete", async () => { await deleteItem(item.id); window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT)); router.push(returnHref); })}
    />
  </div>;
}
