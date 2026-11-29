"use client";

import { useTranslations, type Translations } from "@/i18n/use-translations";
import { srOnly } from "@/i18n/rich-tags";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ScrollPanel } from "@/components/ui/scroll-panel";

import { Dialog } from "@base-ui/react/dialog";
import { Tooltip } from "@/components/ui/tooltip";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { itemListTitle, type Item } from "@/domain/item";
import { LibraryItemMedia } from "./library-item-media";
import { NoteContent } from "./note-content";
import { DocumentContent } from "./document-content";
import { getVideoBlob } from "@/persistence/videos";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ArrowLeftIcon, ArrowRightIcon, CloseIcon, ExternalLinkIcon, FullScreenIcon, LinkIcon, NoteIcon } from "./shell-icons";
import { ItemTypeIcon } from "./item-type-icon";
import { MediaViewerToolbar } from "./media-viewer-toolbar";
import { linkCardHost } from "@/domain/card-display";
import type { LinkItem } from "@/domain/link";
import { linkCoverAssetId } from "@/domain/link-screenshot";
import { LinkScreenshotStrip, linkStripOptions } from "./link-screenshot-strip";
import { useThumbnailObjectUrl } from "./use-thumbnail-object-url";
import { VideoPlayer } from "./video-player";
import { ItemPreviewContentTransition, ItemPreviewTransition, ItemViewTransition } from "./item-view-transition";
import { buttonClassName, iconButtonClassName } from "@/components/ui/button";
import { inlineArrowStep } from "@/lib/reading-direction";

type Props = {
  item: Item | null;
  index: number;
  count: number;
  onMove: (step: number) => void;
  onClose: () => void;
  onOpenItem: (item: Item, animate?: boolean) => void;
  returnFocus: () => HTMLElement | null;
  sharedOpening?: boolean;
  /** `label` and `description` name the review (Unsorted review by default). */
  review?: {
    footer: ReactNode; organization: ReactNode; emptyState: ReactNode; progress: ReactNode; busy: boolean; label?: string; description?: string;
    /** Shown instead of the item's saved content, for an item that isn't in the library yet. */
    content?: ReactNode;
  };
};

export function LibraryQuickPreview({ item, index, count, onMove, onClose, onOpenItem, returnFocus, sharedOpening = false, review }: Props) {
  const popupRef = useRef<HTMLDivElement>(null);
  const t = useTranslations("QuickPreview");
  // The finished-review screen has no item to morph from, so each dialog gets its own transition name; two can be
  // mounted at once while one closes and the next opens.
  const instance = useId().replace(/[^a-zA-Z0-9]/g, "");
  const openingFullItem = useRef(false);
  const title = item ? previewTitle(t, item) : "";
  const detail = item ? previewDetail(t, item) : "";
  const subtitle = review ? t("reviewDetail", { label: review.label ?? t("unsortedReview"), detail }) : detail;
  const reviewing = review !== undefined;
  const progress = review ? review.progress : <p role="status" aria-live="polite" className="rounded-full border border-border-edge bg-transparent px-2.5 py-1 text-center text-xs tabular-nums text-text-secondary">{t.rich("position", { title, index: index + 1, total: count, sr: srOnly })}</p>;
  useEffect(() => { if (reviewing) popupRef.current?.focus({ preventScroll: true }); }, [reviewing, item?.id]);
  useEffect(() => { if (item) openingFullItem.current = false; }, [item]);
  function openFullItem(animate = false) {
    if (!item || review?.busy) return;
    openingFullItem.current = true;
    onOpenItem(item, animate);
  }
  return <Dialog.Root open={item !== null || review !== undefined} onOpenChange={open => { if (!open) onClose(); }}>
    <Dialog.Portal>
      <ItemPreviewTransition itemId={item?.id ?? `review-complete-${instance}`} source>
      <Dialog.Viewport className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto p-4">
        <Dialog.Backdrop className="ui-backdrop fixed inset-0 z-0" />
        <Dialog.Popup ref={popupRef} finalFocus={() => openingFullItem.current ? false : returnFocus()} initialFocus={popupRef}
          data-shared-opening={sharedOpening ? "" : undefined}
          className="library-quick-preview confirm-dialog-popup ui-popover relative z-[1] flex h-[min(48rem,calc(100dvh-2rem))] w-full max-w-4xl flex-col gap-4 overflow-hidden p-4 outline-none"
          onKeyDown={event => {
            if (review?.busy || event.defaultPrevented || event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            if ((event.target as HTMLElement).closest('[role="dialog"]') !== event.currentTarget) return;
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              onClose();
              return;
            }
            const target = event.target as HTMLElement;
            if (target.closest('input, textarea, select, video, [contenteditable=true], [data-video-player]')) return;
            if (["ArrowUp", "ArrowDown"].includes(event.key) && target.closest("[data-preview-scroll]")) return;
            if (event.key.startsWith("Arrow")) {
              event.preventDefault();
              popupRef.current?.focus({ preventScroll: true });
              onMove(event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : inlineArrowStep(event.key, event.currentTarget));
            } else if (target === event.currentTarget && event.key === " ") {
              event.preventDefault();
              onClose();
            } else if (target === event.currentTarget && event.key === "Enter" && item) {
              event.preventDefault();
              openFullItem();
            }
          }}
        >
          {item ? <>
            <div className={`library-preview-surface relative flex min-h-[min(12rem,35dvh)] flex-1 flex-col overflow-hidden rounded-panel border border-border-edge bg-bg-card ${review ? "library-review-content" : ""}`}>
            <div data-review-header className="flex shrink-0 items-start gap-4 p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-control-xs bg-bg-raised text-text-secondary">
                <ItemTypeIcon item={item} className="size-6" />
              </span>
              <div className="min-w-0 flex-1">
                <PreviewTitle key={title} title={title} />
                <p className="mt-1 truncate text-xs text-text-secondary">{subtitle}</p>
              </div>
              <Dialog.Description className="sr-only">{review ? review.description ?? t("reviewDescription") : t("previewDescription")}</Dialog.Description>
              <Dialog.Close disabled={review?.busy} aria-label={t("closePreview")} className={iconButtonClassName({ size: "lg" })}><CloseIcon /></Dialog.Close>
            </div>
            <div key={item.id} className={`${review ? "min-h-[min(6rem,15dvh)]" : "min-h-0"} flex-1 overflow-hidden outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-border-focus`} tabIndex={0} role="region" aria-label={t("previewContent")}>
              {review?.content ?? <PreviewContent item={item} reviewing={reviewing} onGalleryStep={() => popupRef.current?.focus({ preventScroll: true })} />}
            </div>
            {/* In its own row, not over the content, so long text never runs under the counter. */}
            <div className="flex shrink-0 justify-center px-4 pb-4">{progress}</div>
            </div>
            {review ? review.organization : null}
            <footer className={review ? "shrink-0" : "library-preview-footer shrink-0"}>
              {review ? review.footer : <>
              <div className="library-preview-navigation flex items-center gap-2">
                <Tooltip content={t("previousItem")} describe={false}><button type="button" className={buttonClassName({ size: "none", className: "min-h-11 shrink-0 gap-2 ps-2 pe-3 text-sm disabled:opacity-50" })} aria-label={t("previousItem")} disabled={index <= 0} onClick={() => onMove(-1)}><ArrowLeftIcon className="size-4" />{t("back")}</button></Tooltip>
              </div>
              <div className="library-preview-confirm"><button type="button" className={buttonClassName({ variant: "primary", size: "none", className: "min-h-11 gap-2 ps-2 pe-3 text-sm font-medium" })} onClick={event => openFullItem(event.detail > 0)}><FullScreenIcon className="size-4" />{t("openFullItem")}</button></div>
              <div className="library-preview-next"><Tooltip content={t("nextItem")} describe={false}><button type="button" className={buttonClassName({ size: "none", className: "min-h-11 shrink-0 gap-2 ps-3 pe-2 text-sm disabled:opacity-50" })} aria-label={t("nextItem")} disabled={index >= count - 1} onClick={() => onMove(1)}>{t("next")}<ArrowRightIcon className="size-4" /></button></Tooltip></div>
              </>}
            </footer>
          </> : review ? <>
            <div className="library-preview-surface library-review-content relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-panel border border-border-edge bg-bg-card">
            <div data-review-header className="flex shrink-0 items-center justify-between gap-4 p-4">
              <Dialog.Title className="text-lg font-semibold">{review.label ?? t("unsortedReview")}</Dialog.Title>
              <Dialog.Close disabled={review.busy} aria-label={t("closePreview")} className={iconButtonClassName({ size: "lg" })}><CloseIcon /></Dialog.Close>
            </div>
            <Dialog.Description className="sr-only">{t("emptyReviewDescription", { label: review.label ?? t("unsortedReview") })}</Dialog.Description>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-16">{review.emptyState}</div>
            <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center">{review.progress}</div>
            </div>
            <footer className="shrink-0">{review.footer}</footer>
          </> : null}
        </Dialog.Popup>
      </Dialog.Viewport>
      </ItemPreviewTransition>
    </Dialog.Portal>
  </Dialog.Root>;
}

function previewTitle(t: Translations<"QuickPreview">, item: Item): string {
  if (item.title.trim()) return item.title;
  if (item.type === "link") return itemListTitle(item);
  return item.type === "note" ? t("untitledNote") : item.type === "image" ? t("image") : t("video");
}

/** What sits under the title: the file name, the site, how many images, or the note's format. */
function previewDetail(t: Translations<"QuickPreview">, item: Item): string {
  switch (item.type) {
    case "document": return item.sourceFileName;
    case "link": return linkCardHost(item);
    case "image": return t("imageCount", { count: item.assetIds.length });
    case "video": return t("localVideo");
    case "note": return item.format === "markdown" ? t("markdown") : t("plainText");
  }
}

function PreviewTitle({ title }: { title: string }) {
  const titleRef = useRef<HTMLElement>(null);
  const [truncated, setTruncated] = useState(false);
  useEffect(() => {
    const node = titleRef.current;
    if (!node) return;
    const measure = () => setTruncated(node.scrollWidth > node.clientWidth);
    const frame = requestAnimationFrame(measure);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(node);
    window.addEventListener("resize", measure);
    return () => { cancelAnimationFrame(frame); observer?.disconnect(); window.removeEventListener("resize", measure); };
  }, []);
  return <Dialog.Title className="min-w-0 flex-1 text-lg font-semibold text-text-primary">
    <Tooltip content={<ScrollArea className="flex min-h-0 flex-col" viewportClassName="min-h-0 flex-1 whitespace-pre-wrap break-words">{title}</ScrollArea>}
      disabled={!truncated} side="bottom" align="start" collisionPadding={16} layerClassName="z-[90]" unstyled
      className="ui-popover flex max-h-[min(16rem,40dvh)] max-w-[min(32rem,calc(100vw-2rem))] flex-col overflow-hidden px-3 py-2 text-sm font-normal">
      <span ref={(node: HTMLElement | null) => { titleRef.current = node; }} tabIndex={truncated ? 0 : -1}
        className="block truncate rounded-sm outline-none focus-visible:ring-1 focus-visible:ring-border-focus">
        {title}
      </span>
    </Tooltip>
  </Dialog.Title>;
}

function PreviewContent({ item, onGalleryStep, reviewing }: { item: Item; onGalleryStep: () => void; reviewing: boolean }) {
  const t = useTranslations("QuickPreview");
  if (item.type === "note") return <ScrollPanel className="h-full min-h-0" viewportClassName="scroll-fade overscroll-contain px-4" contentClassName="!flex min-h-full" viewportProps={{ "data-preview-scroll": "", tabIndex: 0 }}>
    <ItemPreviewContentTransition itemId={item.id} source>
    <NoteContent className={`library-preview-document w-full shrink-0 pb-4 ${reviewing ? "" : "mx-auto max-w-prose"}`} content={item.content} format={item.format ?? "plain"} />
    </ItemPreviewContentTransition>
  </ScrollPanel>;
  if (item.type === "image") return <ImagePreview item={item} onGalleryStep={onGalleryStep} />;
  if (item.type === "video") return <div className="flex h-full min-h-0 flex-col gap-4 px-4 pb-4">
    <div className="grid min-h-0 min-w-0 flex-1 place-items-center" data-preview-media>
      <ItemPreviewContentTransition itemId={item.id} source><PreviewVideo key={item.assetId} assetId={item.assetId} title={previewTitle(t, item)} /></ItemPreviewContentTransition>
    </div>
    {item.noteContent ? <ScrollPanel className="flex max-h-[35%] shrink-0 flex-col" viewportClassName="scroll-fade min-h-0 flex-1 overscroll-contain" viewportProps={{ "data-preview-scroll": "", tabIndex: 0, role: "region", "aria-label": t("videoNotes") }}>
      <NoteContent className="library-preview-document mx-auto max-w-prose" content={item.noteContent} format={item.noteFormat ?? "plain"} />
    </ScrollPanel> : null}
  </div>;
  if (item.type === "document") return <ScrollPanel className="h-full min-h-0" viewportClassName="overscroll-contain px-4 pb-4" viewportProps={{ "data-preview-scroll": "", "data-document-scroll": "", tabIndex: 0 }}>
    <ItemViewTransition itemId={item.id} assetId={item.assetId} kind="document" source preview><div className={item.format === "pdf" ? "min-w-0" : "library-preview-document mx-auto max-w-prose"}><DocumentContent item={item} /></div></ItemViewTransition>
    {item.noteContent ? <section aria-label={t("documentNotes")} className="mx-auto mt-5 max-w-prose border-t border-border-control pt-4"><p className="mb-3 flex items-center gap-2 text-xs font-medium text-text-secondary"><NoteIcon className="size-4" />{t("notes")}</p><NoteContent content={item.noteContent} format={item.noteFormat ?? "plain"} /></section> : null}
  </ScrollPanel>;
  return <LinkPreview key={item.id} item={item} reviewing={reviewing} />;
}

function LinkPreview({ item, reviewing }: { item: LinkItem; reviewing: boolean }) {
  const t = useTranslations("QuickPreview");
  const cover = linkCoverAssetId(item);
  const [selected, setSelected] = useState(cover);
  const shown = selected && linkStripOptions(item, true).some(option => option.assetId === selected) ? selected : cover;
  const details = <ItemPreviewContentTransition itemId={item.id} source><div className={`flex w-full flex-col gap-4 ${reviewing ? "" : "mx-auto max-w-prose"}`}>
    <a href={item.url} target="_blank" rel="noreferrer" data-preview-source aria-label={t("openSource", { url: item.url })} className={buttonClassName({ size: "none", className: "min-h-11 max-w-full self-start gap-2 px-3 text-sm text-text-secondary justify-start" })}><LinkIcon className="size-4" /><span className="truncate">{linkCardHost(item)}</span><ExternalLinkIcon className="size-4" /></a>
    {item.previewDescription ? <p className="whitespace-pre-wrap break-words text-text-secondary">{item.previewDescription}</p> : null}
    {item.noteContent ? <section aria-label={t("linkNotes")} className="border-t border-border-control pt-4"><p className="mb-3 flex items-center gap-2 text-xs font-medium text-text-secondary"><NoteIcon className="size-4" />{t("notes")}</p><NoteContent className="library-preview-document" content={item.noteContent} format={item.noteFormat ?? "plain"} /></section> : null}
  </div></ItemPreviewContentTransition>;
  return shown ? <div className="flex h-full min-h-0 flex-col gap-4 px-4 pb-4">
    <div className="grid min-h-0 min-w-0 flex-1 place-items-center" data-preview-media>
      <LibraryItemMedia item={item} assetId={shown === cover ? undefined : shown} variant="preview" />
    </div>
    <LinkScreenshotStrip link={item} selected={shown} onSelect={setSelected} includePreview label={t("linkImages")} className="shrink-0 justify-center" />
    <ScrollPanel className="flex max-h-[35%] shrink-0 flex-col" viewportClassName="scroll-fade min-h-0 flex-1 overscroll-contain" viewportProps={{ "data-preview-scroll": "", tabIndex: 0, role: "region", "aria-label": t("linkDetails") }}>{details}</ScrollPanel>
  </div> : <ScrollPanel className="h-full min-h-0" viewportClassName="scroll-fade overscroll-contain px-4" contentClassName="!flex min-h-full" viewportProps={{ "data-preview-scroll": "", tabIndex: 0 }}><div className="m-auto w-full shrink-0 pb-4">{details}</div></ScrollPanel>;
}

function ImagePreview({ item, onGalleryStep }: { item: Extract<Item, { type: "image" }>; onGalleryStep: () => void }) {
  const [slide, setSlide] = useState(0);
  const t = useTranslations("QuickPreview");
  const [imageSizing, setImageSizing] = useState<"fit" | "scroll">("fit");
  return <div className="media-viewer-frame flex h-full min-h-0 flex-col gap-4 px-4 pb-4">
    <MediaViewerToolbar view={<SegmentedControl label={t("imageSizing")} value={imageSizing} onChange={setImageSizing} className="w-40"
      choices={[{ value: "fit", label: t("fit"), ariaLabel: t("fitImage") }, { value: "scroll", label: t("scroll"), ariaLabel: t("scrollImage") }]} />}
      navigation={item.assetIds.length === 1 ? null : <div className="flex items-center justify-center gap-1.5">
        <Tooltip content={t("previousGalleryImage")} describe={false}><button type="button" className={iconButtonClassName({ size: "md", className: "size-[var(--viewer-control-size,2.75rem)] disabled:opacity-40" })} aria-label={t("previousGalleryImage")} disabled={slide === 0} onClick={() => { onGalleryStep(); setSlide(slide - 1); }}><ArrowLeftIcon className="size-4" /></button></Tooltip>
        <span className="whitespace-nowrap text-xs tabular-nums text-text-secondary">{t.rich("galleryPosition", { index: slide + 1, total: item.assetIds.length, sr: srOnly })}</span>
        <Tooltip content={t("nextGalleryImage")} describe={false}><button type="button" className={iconButtonClassName({ size: "md", className: "size-[var(--viewer-control-size,2.75rem)] disabled:opacity-40" })} aria-label={t("nextGalleryImage")} disabled={slide >= item.assetIds.length - 1} onClick={() => { onGalleryStep(); setSlide(slide + 1); }}><ArrowRightIcon className="size-4" /></button></Tooltip>
      </div>} />
    <ScrollPanel key={slide} orientation="both" className="min-h-[min(6rem,20dvh)] min-w-0 flex-1"
      viewportProps={{ "data-preview-media": "", "data-image-sizing": imageSizing, "data-preview-scroll": imageSizing === "scroll" ? "" : undefined, tabIndex: imageSizing === "scroll" ? 0 : -1, role: "region", "aria-label": t("imageViewport") }}>
      <LibraryItemMedia item={item} variant="preview" assetId={item.assetIds[slide]} />
    </ScrollPanel>
    {item.caption ? <ScrollPanel className="flex min-h-0 max-h-[35%] shrink flex-col" viewportClassName="scroll-fade min-h-0 flex-1 overscroll-contain" viewportProps={{ "data-preview-scroll": "", tabIndex: 0, role: "region", "aria-label": t("imageNotes") }}>
      <NoteContent className="library-preview-document mx-auto max-w-prose" content={item.caption} format={item.captionFormat ?? "plain"} />
    </ScrollPanel> : null}
  </div>;
}

function PreviewVideo({ assetId, title }: { assetId: string; title: string }) {
  const [media, setMedia] = useState<{ url: string | null; error: boolean }>({ url: null, error: false });
  const [ready, setReady] = useState(false);
  const t = useTranslations("QuickPreview");
  const poster = useThumbnailObjectUrl(assetId);
  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;
    void getVideoBlob(assetId).then(blob => {
      if (cancelled) return;
      if (!blob) { setMedia({ url: null, error: true }); return; }
      url = URL.createObjectURL(blob);
      setMedia({ url, error: false });
    }).catch(() => { if (!cancelled) setMedia({ url: null, error: true }); });
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url); };
  }, [assetId]);
  if (media.error) return <p role="alert" className="text-sm text-text-secondary">{t("videoError")}</p>;
  return <div className="preview-video-frame" onLoadedMetadataCapture={() => setReady(true)}>
    <div role={ready ? undefined : "status"} aria-label={ready ? undefined : t("loadingVideo")} aria-hidden={ready || undefined} data-ready={ready} className="preview-video-loading"><span className="sr-only">{t("loadingVideoProgress")}</span><span aria-hidden="true" /></div>
    {media.url ? <div data-ready={ready} className="preview-video-media size-full min-h-0 min-w-0">
      <VideoPlayer src={media.url} poster={poster ?? undefined} title={title} onError={() => setMedia({ url: null, error: true })} />
    </div> : null}
  </div>;
}
