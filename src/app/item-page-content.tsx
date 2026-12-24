"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getItem } from "@/persistence/items";
import { ImageItemPage } from "./image-item-page";
import { LinkItemPage } from "./link-item-page";
import { NoteItemPage } from "./note-item-page";
import { VideoItemPage } from "./video-item-page";
import { DocumentItemPage } from "./document-item-page";

import { readItemNavigation } from "./item-navigation-snapshot";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { trackEvent } from "./product-analytics";
import { ItemPageLoading } from "./library-loading-content";
import { Button, buttonClassName } from "@/components/ui/primitives/button";
import { useTranslations } from "@/i18n/use-translations";

export function ItemPageContent({ itemId, returnHref }: { itemId: string; returnHref: string }) {
  const t = useTranslations("ItemPageContent");
  const [initialSnapshot] = useState(() => readItemNavigation(itemId));
  // For item_opened: from search when the way back keeps a query; from the library when it left a navigation snapshot.
  const [openedFrom] = useState(() => new URLSearchParams(returnHref.split("?")[1] ?? "").has("q") ? "search" : initialSnapshot ? "library" : "direct");
  const [loadedType, setType] = useState<"loading" | "image" | "link" | "note" | "video" | "document" | "missing" | "error">(initialSnapshot?.item.type ?? "loading");

  const [loadAttempt, setLoadAttempt] = useState(0);
  const [loadedItemId, setLoadedItemId] = useState(itemId);
  const type = loadedItemId === itemId ? loadedType : "loading";

  // Swapping views unmounts an open editor and its draft, so a new type waits until the editor closes.
  const editorOpen = useRef(false);
  const followTypeRef = useRef<(() => void) | null>(null);
  const onEditorOpenChange = useCallback((open: boolean) => {
    editorOpen.current = open;
    if (!open) followTypeRef.current?.();
  }, []);

  useEffect(() => {
    let active = true;
    void getItem(itemId)
      .then((item) => {
        if (active) {
          if (item) trackEvent("item_opened", { item_type: item.type, from: openedFrom });
          setLoadedItemId(itemId);
          if (!editorOpen.current) setType(
            item?.type === "image" || item?.type === "link" || item?.type === "note" || item?.type === "video" || item?.type === "document"
              ? item.type
              : "missing",
          );
        }
      })
      .catch(() => {
        if (active) { setLoadedItemId(itemId); setType("error"); }
      });
    // A link saved without its URL becomes a note; follow the new type.
    const followType = () => {
      void getItem(itemId).then((item) => {
        if (active && !editorOpen.current && (item?.type === "link" || item?.type === "note")) setType((current) => current === "link" || current === "note" ? item.type : current);
      }).catch(() => {});
    };
    followTypeRef.current = followType;
    window.addEventListener(ITEMS_CHANGED_EVENT, followType);
    return () => {
      active = false;
      followTypeRef.current = null;
      window.removeEventListener(ITEMS_CHANGED_EVENT, followType);
    };
  }, [itemId, loadAttempt, openedFrom]);

  if (type === "image") return <ImageItemPage key={itemId} itemId={itemId} returnHref={returnHref} initialSnapshot={initialSnapshot} />;
  if (type === "link") return <LinkItemPage key={itemId} itemId={itemId} returnHref={returnHref} initialSnapshot={initialSnapshot} onEditorOpenChange={onEditorOpenChange} />;
  if (type === "note") return <NoteItemPage key={itemId} itemId={itemId} returnHref={returnHref} initialSnapshot={initialSnapshot} onEditorOpenChange={onEditorOpenChange} />;
  if (type === "video") return <VideoItemPage key={itemId} itemId={itemId} returnHref={returnHref} initialSnapshot={initialSnapshot} />;
  if (type === "document") return <DocumentItemPage key={itemId} itemId={itemId} returnHref={returnHref} initialSnapshot={initialSnapshot} />;
  if (type === "loading") return <ItemPageLoading returnHref={returnHref} />;
  const message =
    type === "error"
        ? t("loadFailed")
        : t("notFound");
  return (
    <main className="grid min-h-dvh place-items-center bg-bg-canvas p-5">
      <div className="text-center">
        <p role={type === "error" ? "alert" : "status"} className="text-text-secondary">{message}</p>
        {type === "error" ? <Button size="lg" className="mt-5" onClick={() => { setType("loading"); setLoadAttempt(attempt => attempt + 1); }}>{t("retry")}</Button> : null}
        <Link
          href={returnHref}
          className={buttonClassName({ size: "lg", className: "mt-5" })}
        >
          {t("returnToLibrary")}
        </Link>
        {type === "missing" ? <Link href="/trash" className={buttonClassName({ size: "lg", className: "ms-2" })}>{t("openTrash")}</Link> : null}
      </div>
    </main>
  );
}
