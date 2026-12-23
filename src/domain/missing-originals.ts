import { articleAssetIds } from "./article";
import { untitledItemName, type Item, type ItemTitle } from "./item";
import { itemActionLabel } from "./item-label";
import { noteImageAssetIds } from "./note";

export type MissingOriginal = { title: ItemTitle; inTrash: boolean };

/** What an item outside Trash lets people do about a missing file, besides deleting the item. */
type Fix = "note" | "image" | "article";

/**
 * Items a backup can't include because a file of theirs is gone. Folder backup settings store it, so it
 * holds data, not text.
 */
export type MissingOriginals = {
  count: number;
  /** The first few, items outside Trash first. */
  items: MissingOriginal[];
  fixes: Fix[];
  /** Deleting for good: the last resort, the only way, or the only step left when every item is in Trash. */
  removal: "ifUnfixed" | "required" | "fromTrash";
};

const NAMED_ITEMS = 3;

type OriginalIds = { images: ReadonlySet<string>; videos: ReadonlySet<string>; documents: ReadonlySet<string> };

/** Whether a restore would refuse the item because a file of its own is gone. Link previews and screenshots may be missing. */
function lacksOriginal(item: Item, ids: OriginalIds): boolean {
  switch (item.type) {
    case "note": return noteImageAssetIds(item.content).some((id) => !ids.images.has(id));
    case "link": return articleAssetIds(item.article).some((id) => !ids.images.has(id));
    case "image": return item.assetIds.length === 0 || item.assetIds.some((id) => !ids.images.has(id));
    case "video": return !ids.videos.has(item.assetId);
    case "document": return !ids.documents.has(item.assetId);
  }
}

function fixFor(item: Item): Fix[] {
  if (item.type === "note" || item.type === "image") return [item.type];
  return item.type === "link" ? ["article"] : [];
}

/** The items whose own files are missing, or null when every item has its files. */
export function findMissingOriginals(items: readonly Item[], ids: OriginalIds): MissingOriginals | null {
  const missing = items.filter((item) => lacksOriginal(item, ids));
  if (!missing.length) return null;
  const active = missing.filter((item) => item.deletedAt === undefined);
  const trashed = missing.filter((item) => item.deletedAt !== undefined);
  const fixes = [...new Set(active.flatMap(fixFor))];
  return {
    count: missing.length,
    items: [...active, ...trashed].slice(0, NAMED_ITEMS)
      .map((item) => ({ title: itemActionLabel(item), inTrash: item.deletedAt !== undefined })),
    fixes,
    removal: !active.length ? "fromTrash" : fixes.length ? "ifUnfixed" : "required",
  };
}

/** English for logs and agents, the same text as the catalogue message. */
export function missingOriginalsMessage({ count, items, fixes, removal }: MissingOriginals): string {
  const rest = count - items.length;
  const number = (value: number) => value.toLocaleString("en");
  const names = new Intl.ListFormat("en").format([
    ...items.map(({ title, inTrash }) => `“${"text" in title ? title.text : untitledItemName(title.untitled)}”${inTrash ? " (in Trash)" : ""}`),
    ...(rest > 0 ? [`${number(rest)} more ${rest === 1 ? "item" : "items"}`] : []),
  ]);
  const them = count === 1 ? "it" : "them";
  return [
    count === 1
      ? `No backup was made because an original file is missing from this item: ${names}.`
      : `No backup was made because original files are missing from ${number(count)} items: ${names}.`,
    ...(fixes.includes("note") ? ["For a note, edit it, remove the missing image and save."] : []),
    ...(fixes.includes("image") ? ["For an image, open it and replace the missing image, or remove it if the item has others."] : []),
    ...(fixes.includes("article") ? ["For a saved article, open the link and choose Update saved article."] : []),
    removal === "fromTrash" ? `To back up again, open Trash and delete ${them} permanently.`
      : removal === "required" ? `To back up again, move ${them} to Trash, then delete ${them} permanently there.`
      : "If you can't fix an item, move it to Trash, then delete it permanently there.",
  ].join(" ");
}
