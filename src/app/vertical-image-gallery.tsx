"use client";

import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { ImageItem } from "@/domain/image";
import { LibraryItemMedia } from "./library-item-media";
import { ImageIcon } from "@/components/ui/primitives/icons";
import { CurrentImageMenu } from "./image-actions-menu";
import { ImageToolsPanel } from "./image-tools-panel";
import { useNearViewport } from "./use-near-viewport";
import { useTranslations } from "@/i18n/use-translations";

export function VerticalImageGallery({ item, active, busy, toolsDisabled, listRef, scrollRef, preserveScrollAnchor, onOpen, onReplace, onRemove }: {
  item: ImageItem;
  active: boolean;
  busy: boolean;
  toolsDisabled: boolean;
  listRef: RefObject<HTMLOListElement | null>;
  scrollRef: RefObject<HTMLElement | null>;
  preserveScrollAnchor: () => () => void;
  onOpen: (index: number) => void;
  onReplace: (index: number) => void;
  onRemove: (index: number) => void;
}) {
  const t = useTranslations("VerticalImageGallery");
  return (
    <ol ref={listRef} hidden={!active} aria-label={t("list")} className="isolate space-y-6">
      {item.assetIds.map((assetId, index) => (
        <li key={`${assetId}-${index}`} data-gallery-index={index} data-gallery-asset={assetId}>
          <ScrollImage item={item} assetId={assetId} index={index} active={active} busy={busy} toolsDisabled={toolsDisabled} scrollRef={scrollRef} preserveScrollAnchor={preserveScrollAnchor} onOpen={() => onOpen(index)} onReplace={() => onReplace(index)} onRemove={() => onRemove(index)} />
        </li>
      ))}
    </ol>
  );
}

function ScrollImage({ item, assetId, index, active, busy, toolsDisabled, scrollRef, preserveScrollAnchor, onOpen, onReplace, onRemove }: {
  item: ImageItem;
  assetId: string;
  index: number;
  active: boolean;
  busy: boolean;
  toolsDisabled: boolean;
  scrollRef: RefObject<HTMLElement | null>;
  preserveScrollAnchor: () => () => void;
  onOpen: () => void;
  onReplace: () => void;
  onRemove: () => void;
}) {
  const t = useTranslations("VerticalImageGallery");
  const { ref, near } = useNearViewport("600px 0px", scrollRef);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const restorePosition = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    restorePosition.current?.();
    restorePosition.current = null;
  }, [dimensions]);

  function imageLoaded(_ratio: number, nextDimensions: { width: number; height: number }) {
    if (nextDimensions.width === dimensions?.width && nextDimensions.height === dimensions.height) return;
    restorePosition.current = preserveScrollAnchor();
    setDimensions(nextDimensions);
  }

  return (
    <figure className="mx-auto w-full max-w-full">
      <ImageToolsPanel item={item} assetId={assetId} slide={index} disabled={toolsDisabled}>
      <div ref={ref} style={{ width: dimensions?.width, aspectRatio: dimensions ? dimensions.width / dimensions.height : 4 / 3 }} className="relative mx-auto max-w-full bg-bg-image-viewer">
        <div className="absolute end-3 top-3 z-10">
          <CurrentImageMenu label={t("imageActions", { index: index + 1 })} busy={busy} canRemove={item.assetIds.length > 1} onReplace={onReplace} onRemove={onRemove} />
        </div>
        {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- a gallery image is the hit area that opens the viewer */}
        <button
          type="button"
          className="control-shape-none block size-full cursor-zoom-in focus-visible:outline-1 focus-visible:-outline-offset-2 focus-visible:outline-border-focus"
          aria-label={t("viewFullScreen", { index: index + 1 })}
          onClick={onOpen}
        >
          {active && near ? (
            <LibraryItemMedia item={item} assetId={assetId} variant="viewer" onImageLoad={imageLoaded} />
          ) : (
            // Out of the pointer's way, like the placeholders in LibraryItemMedia.
            <span className="pointer-events-none flex size-full items-center justify-center text-text-secondary" aria-hidden="true"><ImageIcon className="size-8" /></span>
          )}
        </button>
      </div>
      <figcaption className="mt-2 text-xs tabular-nums text-text-secondary">{t("position", { current: index + 1, total: item.assetIds.length })}</figcaption>
      </ImageToolsPanel>
    </figure>
  );
}
