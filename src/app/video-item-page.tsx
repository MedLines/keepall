"use client";

import { ScrollPanel } from "@/components/ui/primitives/scroll-panel";
import { useTranslations } from "@/i18n/use-translations";

import Link from "next/link";
import { ItemPageLoading } from "./library-loading-content";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ItemConflictError, type ItemText, type NewerItemText } from "@/domain/item-text";
import type { VideoItem } from "@/domain/video";
import type { Tag } from "@/domain/tag";
import type { Collection } from "@/domain/collection";
import { resolveItemCollections, resolveItemTags } from "@/domain/item";
import { ConfirmDialog } from "@/components/ui/composed/confirm-dialog";
import { createTag, listTags } from "@/persistence/tags";
import { createCollection, listCollections } from "@/persistence/collections";
import { assignCollectionToItem, clearCollectionOnItem, assignTagToItem, deleteItem, getItem, unassignTagFromItem } from "@/persistence/items";
import { getVideoBlob, updateVideoDetails } from "@/persistence/videos";
import { NoteContent } from "./note-content";
import { VideoItemEditDialog, type VideoDetailsDraft } from "./item-edit-dialog";
import { useThumbnailObjectUrl } from "./use-thumbnail-object-url";
import { ItemOrganizerDrawer } from "./item-organizer-drawer";
import { ItemLibraryDetails } from "./item-library-details";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { DownloadIcon, VideoIcon } from "@/components/ui/primitives/icons";
import { ItemPageHeader } from "./item-page-header";
import { ItemMediaFrame } from "./item-media-frame";
import { VideoPlayer } from "./video-player";
import { ITEM_DETAILS_CONTROL, ITEM_DETAILS_POSITION, ITEM_MEDIA_HEIGHT, ITEM_PAGE_GRID, ITEM_PAGE_SCROLL } from "./item-page-styles";
import type { ItemNavigationSnapshot } from "./item-navigation-snapshot";
import { ItemPreviewContentTransition } from "./item-view-transition";
import { Button, buttonClassName } from "@/components/ui/primitives/button";
import { useItemTitles } from "./use-item-titles";
import { isolate } from "@/i18n/bidi";

type VideoState =
  | { itemId: string; status: "loading" | "missing" | "error" }
  | { itemId: string; status: "ready"; item: VideoItem; tags: Tag[]; collections: Collection[] };

type MediaState =
  | { key: string; status: "loading" | "missing" | "error" }
  | { key: string; status: "ready" | "unsupported"; url: string };

function VideoPlayback({ title, poster, media, onRetry, onError }: { title: string; poster: string | null; media: MediaState; onRetry: () => void; onError: () => void }) {
  const t = useTranslations("VideoItemPage");
  return <ItemMediaFrame className="video-viewer-canvas">
    {media.status === "ready" ? <VideoPlayer key={media.url} title={title} src={media.url} poster={poster ?? undefined} onError={onError} />
      : <div className="grid size-full place-content-center justify-items-center gap-3 p-5 text-center text-text-secondary">
        <VideoIcon />
        {media.status === "loading" ? <span>{t("loadingVideo")}</span> : <>
          <p role="alert" className="text-sm">{media.status === "missing" ? t("fileMissing") : media.status === "unsupported" ? t("unsupported") : t("videoLoadFailed")}</p>
          {media.status === "missing" ? <Link href="/settings#backup-heading" className="text-sm underline underline-offset-2">{t("checkBackups")}</Link> : null}
          <Button className="mx-auto" onClick={onRetry}>{t("retryVideo")}</Button>
        </>}
      </div>}
  </ItemMediaFrame>;
}

export function VideoItemPage({ itemId, returnHref, initialSnapshot }: { itemId: string; returnHref: string; initialSnapshot?: ItemNavigationSnapshot }) {
  const titles = useItemTitles();
  const t = useTranslations("VideoItemPage");
  const router = useRouter();
  const [state, setState] = useState<VideoState>(() => initialSnapshot?.item.id === itemId && initialSnapshot.item.type === "video"
    ? { itemId, status: "ready", item: initialSnapshot.item, tags: initialSnapshot.tags, collections: initialSnapshot.collections }
    : { itemId, status: "loading" });
  const [media, setMedia] = useState<MediaState>({ key: "", status: "loading" });
  const [retry, setRetry] = useState(0);
  const [editing, setEditing] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editConflict, setEditConflict] = useState<NewerItemText | null>(null);
  const [organizerOpen, setOrganizerOpen] = useState(false);
  const [organizerSide, setOrganizerSide] = useState<"left" | "right">("right");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const currentState = state.itemId === itemId ? state : { itemId, status: "loading" as const };
  const videoAssetId = currentState.status === "ready" ? currentState.item.assetId : null;
  const mediaKey = videoAssetId ? JSON.stringify([itemId, videoAssetId, retry]) : "";
  const currentMedia = media.key === mediaKey ? media : { key: mediaKey, status: "loading" as const };
  const poster = useThumbnailObjectUrl(videoAssetId);

  // Reads the video when the page opens and when an edit ends, since it may have changed elsewhere meanwhile.
  useEffect(() => {
    if (editing) return;
    let active = true;
    void Promise.all([getItem(itemId), listTags(), listCollections()]).then(([item, tags, collections]) => {
      if (!active) return;
      setState(item?.type === "video" ? { itemId, status: "ready", item, tags, collections } : { itemId, status: "missing" });
    }).catch(() => { if (active) setState({ itemId, status: "error" }); });
    return () => { active = false; };
  }, [itemId, editing]);

  useEffect(() => {
    if (!videoAssetId) return;
    let active = true;
    let url: string | null = null;
    const key = mediaKey;
    void getVideoBlob(videoAssetId).then((blob) => {
      if (!active) return;
      if (!blob) { setMedia({ key, status: "missing" }); return; }
      url = URL.createObjectURL(blob);
      setMedia({ key, status: "ready", url });
    }).catch(() => { if (active) setMedia({ key, status: "error" }); });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [videoAssetId, mediaKey]);

  if (currentState.status === "loading") return <ItemPageLoading returnHref={returnHref} />;
  if (currentState.status !== "ready") {
    return <main className="grid min-h-dvh place-items-center bg-bg-canvas p-5 text-text-secondary">
      {currentState.status === "missing" ? t("notFound") : t("loadFailed")}
      <Link href={returnHref} className={buttonClassName({ size: "lg", className: "mt-4" })}>{t("returnToLibrary")}</Link>
    </main>;
  }

  const item = currentState.item;
  const tags = resolveItemTags(item, new Map(currentState.tags.map((tag) => [tag.id, tag])));
  const collections = resolveItemCollections(item, new Map(currentState.collections.map((collection) => [collection.id, collection])));
  const applyUpdate = (next: VideoItem, extra?: { tag?: Tag; collection?: Collection }) => {
    setState((current) => current.status === "ready" ? {
      ...current, item: next,
      tags: extra?.tag ? [...current.tags, extra.tag] : current.tags,
      collections: extra?.collection ? [...current.collections, extra.collection] : current.collections,
    } : current);
    window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
  };
  const saveDetails = async (draft: VideoDetailsDraft, base: ItemText) => {
    setBusy(true); setEditError(null); setEditConflict(null);
    try {
      applyUpdate(await updateVideoDetails(itemId, draft, base));
      setEditing(false);
    } catch (error) {
      if (error instanceof ItemConflictError) setEditConflict(error.newer);
      else setEditError(t("saveFailed"));
    } finally {
      setBusy(false);
    }
  };
  const runOrg = async (action: () => Promise<void>) => {
    setBusy(true); setActionError(null);
    try { await action(); } catch { setActionError(t("organizeFailed")); }
    finally { setBusy(false); }
  };

  return <div className={`${initialSnapshot ? "" : "item-startup-content"} flex h-full min-h-0 flex-col overflow-hidden bg-bg-canvas text-text-primary`}>
    <ItemPageHeader returnHref={returnHref} title={item.title} pageTitle={item.title || titles.text({ untitled: "video" })} titleAsHeading />
    <ScrollPanel role="main" className="min-h-0 flex-1" viewportClassName={ITEM_PAGE_SCROLL} viewportProps={{ "data-testid": "item-page-scroll" }}>
      <div className={`${ITEM_PAGE_GRID} ${ITEM_MEDIA_HEIGHT}`}>
        <div className="row-start-2 min-w-0 lg:col-start-1 lg:row-start-1">
          <ItemPreviewContentTransition itemId={item.id}><VideoPlayback title={item.title} poster={poster} media={currentMedia} onRetry={() => setRetry((value) => value + 1)} onError={() => setMedia((current) => current.key === mediaKey && current.status === "ready" ? { ...current, status: "unsupported" } : current)} /></ItemPreviewContentTransition>
          {item.noteContent?.trim() ? <article aria-labelledby="video-notes-heading" className="mt-10 border-t border-border-control pt-7">
            <h2 id="video-notes-heading" className="text-xl font-semibold">{t("notes")}</h2>
            <NoteContent content={item.noteContent} format={item.noteFormat === "markdown" ? "markdown" : "plain"} className="mt-5 text-text-primary" />
          </article> : null}
        </div>
        <ItemLibraryDetails
          label={t("details")}
          summary={{ label: t("type"), value: t("localVideo") }}
          collections={collections}
          tags={tags}
          createdAt={item.createdAt}
          updatedAt={item.updatedAt}
          sourceFileName={item.sourceFileName}
          className={`${ITEM_DETAILS_POSITION} lg:min-h-(--item-viewer-height)`}
          disabled={busy}
          deleteLabel={t("moveToTrash")}
          onEdit={() => { setEditError(null); setEditConflict(null); setEditing(true); }}
          onOrganize={() => { setActionError(null); setOrganizerSide(document.documentElement.dir === "rtl" ? "left" : "right"); setOrganizerOpen(true); }}
          onDelete={() => { setActionError(null); setDeleteOpen(true); }}
          controls={currentMedia.status === "ready" || currentMedia.status === "unsupported"
            ? <a className={ITEM_DETAILS_CONTROL} href={currentMedia.url} download={item.sourceFileName}><DownloadIcon /><span>{t("download")}</span></a>
            : <Button className="min-w-0" disabled><DownloadIcon />{t("download")}</Button>}
        />
      </div>
    </ScrollPanel>
    {editing ? <VideoItemEditDialog item={item} open busy={busy} error={editError} conflict={editConflict} onSave={(draft, base) => void saveDetails(draft, base)} onOpenChange={setEditing} /> : null}
    <ItemOrganizerDrawer open={organizerOpen} onOpenChange={setOrganizerOpen} side={organizerSide} itemTitle={titles.actionLabel(item)}
      tags={tags} collections={collections} tagSuggestions={currentState.tags.map((tag) => ({ id: tag.id, name: tag.name }))}
      collectionSuggestions={currentState.collections.map((collection) => ({ id: collection.id, name: collection.name }))}
      disabled={busy} pendingTag={busy} pendingCollection={busy} tagError={actionError} collectionError={actionError}
      onAddTag={(name) => void runOrg(async () => {
        const tag = await createTag({ name });
        const next = await assignTagToItem(itemId, tag.id);
        if (next.type === "video") applyUpdate(next, { tag });
      })}
      onRemoveTag={(id) => void runOrg(async () => {
        const next = await unassignTagFromItem(itemId, id);
        if (next.type === "video") applyUpdate(next);
      })}
      onMoveToUnsorted={() => void runOrg(async () => {
        const next = await clearCollectionOnItem(itemId);
        if (next.type === "video") applyUpdate(next);
      })}
      onMoveToCollection={(name) => void runOrg(async () => {
        const collection = await createCollection({ name });
        const next = await assignCollectionToItem(itemId, collection.id);
        if (next.type === "video") applyUpdate(next, { collection });
      })}
    />
    <ConfirmDialog open={deleteOpen} onOpenChange={setDeleteOpen} title={t("deleteTitle")} description={t("deleteDescription", { title: isolate(titles.actionLabel(item)) })}
      confirmLabel={t("deleteConfirm")} pendingLabel={t("deletePending")} busy={busy} error={actionError} onConfirm={() => {
        setBusy(true); setActionError(null);
        void deleteItem(itemId).then(() => { window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT)); router.push(returnHref); })
          .catch(() => setActionError(t("deleteFailed")))
          .finally(() => setBusy(false));
      }} />
  </div>;
}
