import {
  coerceLinkPreviewFields,
  linkListTitle,
  type LinkItem,
} from "./link";
import { coerceImageFields, imageListTitle, type ImageItem } from "./image";
import { noteListTitle, type NoteItem } from "./note";
import type { DocumentItem } from "./document";
import type { VideoItem } from "./video";
import { coerceExclusiveCollectionIds } from "./collection";
import { coerceLinkScreenshotFields } from "./link-screenshot";
import type { WithTextHistory } from "./text-history";

export type Item = (NoteItem | LinkItem | ImageItem | VideoItem | DocumentItem) & {
  collectionAddedAt?: number;
};

export type ItemWithOptionalOrgIds = {
  tagIds?: string[];
  collectionIds?: string[];
};

/**
 * An item as the app uses it. Leaves out the list of earlier texts, which only merging reads: the database keeps the
 * stored one on every write, so writing the result back is safe.
 */
export function normalizeItem<T extends ItemWithOptionalOrgIds>(
  item: T,
): T & { tagIds: string[]; collectionIds: string[] } {
  const normalized: WithTextHistory<T & { tagIds: string[]; collectionIds: string[] }> = normalizeStoredItem(item);
  delete normalized.earlierTexts;
  return normalized;
}

/** The same with the list of earlier texts, for backups and merging. */
export function normalizeStoredItem<T extends ItemWithOptionalOrgIds>(
  item: T,
): T & { tagIds: string[]; collectionIds: string[] } {
  const withOrg = {
    ...item,
    tagIds: item.tagIds ?? [],
    collectionIds: coerceExclusiveCollectionIds(item.collectionIds ?? []),
  };

  if ("type" in withOrg && (withOrg as { type?: string }).type === "link") {
    return coerceLinkScreenshotFields({
      ...withOrg,
      ...coerceLinkPreviewFields(withOrg as Partial<LinkItem>),
    });
  }

  if ("type" in withOrg && (withOrg as { type?: string }).type === "image") {
    return {
      ...withOrg,
      ...coerceImageFields(withOrg as Partial<ImageItem>),
    };
  }

  if ("type" in withOrg && (withOrg as { type?: string }).type === "video") {
    return { ...withOrg, noteContent: (withOrg as Partial<VideoItem>).noteContent ?? "" };
  }

  return withOrg;
}

/** An item's display title, or `untitled` with its type when it has none for the interface to name. */
export type ItemTitle = { text: string } | { untitled: Item["type"] };

/** English names for untitled items, in agent-facing text. The interface translates `untitled`. */
const UNTITLED: Record<Item["type"], string> = { note: "Untitled note", image: "Image", video: "Video", link: "Link", document: "Document" };

export function untitledItemName(type: Item["type"]): string {
  return UNTITLED[type];
}

export function itemListTitleData(item: Item): ItemTitle {
  if (item.type === "note") {
    const title = noteListTitle(item);
    return !item.title && title === UNTITLED.note ? { untitled: "note" } : { text: title };
  }
  if (item.type === "image") {
    const title = imageListTitle(item);
    return title === null ? { untitled: "image" } : { text: title };
  }
  if (item.type === "video") return item.title ? { text: item.title } : { untitled: "video" };
  if (item.type === "document") return { text: item.title || item.sourceFileName };
  return { text: linkListTitle(item) };
}

/** The list title in English, for agents and context packs. */
export function itemListTitle(item: Item): string {
  const title = itemListTitleData(item);
  return "text" in title ? title.text : UNTITLED[title.untitled];
}

export function resolveItemTagNames(
  item: Item,
  tagsById: Map<string, { name: string }>,
): string[] {
  return resolveItemTags(item, tagsById).map((tag) => tag.name);
}

/** Tags on an item that still exist in the library (id + display name). */
export function resolveItemTags(
  item: Item,
  tagsById: Map<string, { name: string }>,
): { id: string; name: string }[] {
  return item.tagIds
    .map((id) => {
      const name = tagsById.get(id)?.name;
      return name ? { id, name } : null;
    })
    .filter((tag): tag is { id: string; name: string } => tag !== null);
}

export function itemHasTag(item: Item, tagId: string): boolean {
  return item.tagIds.includes(tagId);
}

export function resolveItemCollectionNames(
  item: Item,
  collectionsById: Map<string, { name: string }>,
): string[] {
  return item.collectionIds
    .map((id) => collectionsById.get(id)?.name)
    .filter((name): name is string => Boolean(name));
}

export function resolveItemCollections(
  item: Item,
  collectionsById: Map<string, { name: string }>,
): { id: string; name: string }[] {
  return item.collectionIds
    .map((id) => {
      const name = collectionsById.get(id)?.name;
      return name ? { id, name } : null;
    })
    .filter(
      (collection): collection is { id: string; name: string } =>
        collection !== null,
    );
}

export function itemInCollection(item: Item, collectionId: string): boolean {
  return item.collectionIds.includes(collectionId);
}

/** Captured without a collection — the Unsorted inbox. */
export function itemIsUnsorted(item: Item): boolean {
  return item.collectionIds.length === 0;
}
