"use client";

import { memo, type ReactNode } from "react";
import type { Item } from "@/domain/item";
import type { MasonryPlacement } from "./library-masonry";

type Props = {
  item: Item;
  index: number;
  insetInlineStart: number | string;
  width: number | string;
  measureElement: MasonryPlacement["measureElement"];
  renderItem: (item: Item, placement: MasonryPlacement) => ReactNode;
};

/**
 * One card in a windowed view. Scrolling and moving focus redraw the view around it, so the card itself redraws only
 * when the library hands out a new renderItem or its place changes.
 */
export const LibraryCell = memo(function LibraryCell({ item, index, insetInlineStart, width, measureElement, renderItem }: Props) {
  return renderItem(item, { index, measureElement, style: { position: "absolute", top: 0, insetInlineStart, width } });
});
