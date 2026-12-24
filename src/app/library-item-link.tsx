"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { clampImageSlideIndex } from "@/domain/image";
import { libraryViewHref, parseLibraryViewState, type LibraryItemLink } from "@/domain/library-view";
import { listCollections } from "@/persistence/collections";
import { getItem } from "@/persistence/items";
import { listTags } from "@/persistence/tags";
import { prepareItemNavigation } from "./item-navigation-snapshot";
import { itemPageHref } from "./item-page-navigation";
import { returnToLibraryOnEscape } from "./item-route-viewer";
import { ItemPageLoading } from "./library-loading-content";

/** Item pages take the picture to open from the navigation handoff, not from their address. */
async function prepareSlide({ id, slide }: LibraryItemLink) {
  const [item, tags, collections] = await Promise.all([getItem(id), listTags(), listCollections()]);
  if (item?.type !== "image") return;
  prepareItemNavigation({ item, tags, collections, animate: false, previewImageAssetId: item.assetIds[clampImageSlideIndex(item.assetIds, slide)] });
}

/** Sends an address from before item pages (`/?item=<id>&slide=<n>`) to the item's page, in place of its history entry. */
export function LibraryItemLinkRedirect({ link: { id, slide }, search }: { link: LibraryItemLink; search: string }) {
  const router = useRouter();
  const returnHref = libraryViewHref("/", parseLibraryViewState(new URLSearchParams(search)));
  useEffect(() => {
    let cancelled = false;
    async function redirect() {
      if (slide > 0) await prepareSlide({ id, slide }).catch(() => {});
      if (cancelled) return;
      // A browser resolves these two as folders, so they can't name a page.
      const href = id === "." || id === ".." ? returnHref : itemPageHref(id, returnHref);
      returnToLibraryOnEscape(href, returnHref);
      router.replace(href, { scroll: false });
    }
    void redirect();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one redirect per address; the router's identity doesn't matter
  }, [id, slide, returnHref]);
  return <ItemPageLoading returnHref={returnHref} />;
}
