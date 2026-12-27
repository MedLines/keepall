"use client";

import { useEffect, useRef, useState } from "react";
import type { DocumentItem } from "@/domain/document";
import { useTranslations } from "@/i18n/use-translations";
import { getPdfThumbnail, peekPdfThumbnail } from "@/persistence/pdf-thumbnail";
import { DocumentIcon } from "@/components/ui/primitives/document-icon";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { ItemViewTransition } from "./item-view-transition";
import { peekPreviewLayout } from "@/persistence/preview-layouts";
import { LibraryThumbnailImage } from "./library-thumbnail-image";

export function PdfCardThumbnail({ item, compact = false }: {
  item: DocumentItem;
  compact?: boolean;
}) {
  const t = useTranslations("PdfCardThumbnail");
  const frame = useRef<HTMLDivElement>(null);
  const [thumbnail, setThumbnail] = useState<{ assetId: string; image: string | null } | null>(() => {
    const image = peekPdfThumbnail(item.assetId);
    return image ? { assetId: item.assetId, image } : null;
  });
  useEffect(() => {
    let generation = 0;
    let visible = false;
    function refresh() {
      if (!visible) return;
      const request = ++generation;
      void getPdfThumbnail(item.assetId).then(image => {
        if (request === generation) setThumbnail({ assetId: item.assetId, image });
      }).catch(() => {
        if (request === generation) setThumbnail({ assetId: item.assetId, image: null });
      });
    }
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      visible = true; observer.disconnect(); refresh();
    }, { rootMargin: "200px" });
    if (frame.current) observer.observe(frame.current);
    window.addEventListener(ITEMS_CHANGED_EVENT, refresh);
    return () => { generation++; observer.disconnect(); window.removeEventListener(ITEMS_CHANGED_EVENT, refresh); };
  }, [item.assetId]);
  const ready = thumbnail?.assetId === item.assetId;
  const dimensions = peekPreviewLayout(item.assetId);
  return <ItemViewTransition itemId={item.id} assetId={item.assetId} kind="document" source><div ref={frame} data-pdf-preview style={!compact && dimensions ? { aspectRatio: `${dimensions.width} / ${dimensions.height}` } : undefined} className={compact ? "size-full overflow-hidden rounded-[inherit] bg-white" : "media-outline media-squircle-inset w-full overflow-hidden bg-white"}>
    {ready && thumbnail.image ?
      <LibraryThumbnailImage src={thumbnail.image} width={dimensions?.width} height={dimensions?.height} alt={t("firstPage", { title: item.title || item.sourceFileName })} className={`block bg-white ${compact ? "size-full object-cover object-top" : "h-auto w-full"}`} />
      : <div style={!compact && dimensions ? { aspectRatio: `${dimensions.width} / ${dimensions.height}` } : undefined} className={`pointer-events-none flex flex-col items-center justify-center gap-3 text-text-on-paper ${compact ? "size-full" : "aspect-16/10"}`}>
        {ready ? <><DocumentIcon format="pdf" className={compact ? "size-6" : "size-8"} /><span className={compact ? "sr-only" : "text-sm"}>{t("unavailable")}</span></>
          : <span className="sr-only">{t("loading")}</span>}
      </div>}
  </div></ItemViewTransition>;
}
