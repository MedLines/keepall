import {
  formatSkippedBookmarksLog,
  parseBookmarksHtml,
  shouldApplyHtmlCollection,
  type BookmarksHtmlCollectionPolicy,
  type SkippedBookmarkRow,
  BookmarksHtmlParseError,
} from "@/domain/bookmarks-html";
import { itemIsUnsorted } from "@/domain/item";
import { normalizeLinkUrl } from "@/domain/link";
import { deleteCollections, ensureCollection, listCollections } from "./collections";
import {
  assignCollectionToItem,
  assignTagToItem,
  createOrReuseLink,
  deleteItem,
  listItems,
  listTrashedItems,
} from "./items";
import { deleteTags, ensureTag, listTags } from "./tags";
import { ignoreAlreadyDeleted } from "./organization-cleanup";

export type BookmarksHtmlImportSummary = {
  added: number;
  merged: number;
  skipped: number;
  skippedRows: SkippedBookmarkRow[];
  addedLinkIds: string[];
  /** Collections and tags this import created, so an undo can take them away again. */
  createdCollectionIds: string[];
  createdTagIds: string[];
  cancelled?: boolean;
};

export { BookmarksHtmlParseError, formatSkippedBookmarksLog };

/** An import that stopped partway; `summary` lists what it had written by then, so it can be undone. */
export class BookmarksHtmlImportInterruptedError extends Error {
  constructor(readonly summary: BookmarksHtmlImportSummary, cause: unknown) {
    super("Bookmarks import stopped partway", { cause });
    this.name = "BookmarksHtmlImportInterruptedError";
  }
}

/** What an undo of an import takes away. */
export type BookmarksHtmlImportWrites = Pick<BookmarksHtmlImportSummary, "addedLinkIds" | "createdCollectionIds" | "createdTagIds">;

/**
 * Undoes an import: its new links go to Trash, and the collections and tags it created are deleted when no other
 * item uses them. A collection or tag already gone, for example removed in another tab, counts as removed.
 */
export async function undoBookmarksHtmlImport(writes: BookmarksHtmlImportWrites): Promise<void> {
  const added = new Set(writes.addedLinkIds);
  for (const id of writes.addedLinkIds) await deleteItem(id);
  const others = [...await listItems(), ...await listTrashedItems()].filter((item) => !added.has(item.id));
  const unused = (id: string) => !others.some((item) => item.tagIds.includes(id) || item.collectionIds.includes(id));
  const collectionIds = new Set((await listCollections()).map((collection) => collection.id));
  const tagIds = new Set((await listTags()).map((tag) => tag.id));
  await ignoreAlreadyDeleted(deleteCollections(writes.createdCollectionIds.filter((id) => collectionIds.has(id) && unused(id)), "unsorted"));
  await ignoreAlreadyDeleted(deleteTags(writes.createdTagIds.filter((id) => tagIds.has(id) && unused(id))));
}

export async function importBookmarksHtmlMerge(
  html: string,
  options: { collectionPolicy: BookmarksHtmlCollectionPolicy; signal?: AbortSignal; onProgress?: (done: number, total: number) => void },
): Promise<BookmarksHtmlImportSummary> {
  const rows = parseBookmarksHtml(html);
  const summary: BookmarksHtmlImportSummary = {
    added: 0,
    merged: 0,
    skipped: 0,
    skippedRows: [],
    addedLinkIds: [],
    createdCollectionIds: [],
    createdTagIds: [],
  };

  try {
    await importRows(rows, summary, options);
  } catch (error) {
    throw new BookmarksHtmlImportInterruptedError(summary, error);
  }
  options.onProgress?.(summary.added + summary.merged + summary.skipped, rows.length);
  return summary;
}

async function importRows(
  rows: ReturnType<typeof parseBookmarksHtml>,
  summary: BookmarksHtmlImportSummary,
  options: { collectionPolicy: BookmarksHtmlCollectionPolicy; signal?: AbortSignal; onProgress?: (done: number, total: number) => void },
): Promise<void> {
  for (const row of rows) {
    options.onProgress?.(summary.added + summary.merged + summary.skipped, rows.length);
    if (options.signal?.aborted) { summary.cancelled = true; break; }
    const normalized = normalizeLinkUrl(row.url);
    if (!normalized) {
      summary.skipped += 1;
      summary.skippedRows.push({
        url: row.url,
        title: row.title,
        reason: "Invalid or unsupported URL",
      });
      continue;
    }

    let linkResult: Awaited<ReturnType<typeof createOrReuseLink>>;
    try {
      linkResult = await createOrReuseLink({
        url: row.url,
        title: row.title,
      });
    } catch {
      summary.skipped += 1;
      summary.skippedRows.push({
        url: row.url,
        title: row.title,
        reason: "Could not save link",
      });
      continue;
    }

    const { link, created } = linkResult;
    if (created) {
      summary.added += 1;
      summary.addedLinkIds.push(link.id);
    } else {
      summary.merged += 1;
    }

    for (const tagName of row.tagNames) {
      const { tag, created: tagCreated } = await ensureTag({ name: tagName });
      if (tagCreated) summary.createdTagIds.push(tag.id);
      await assignTagToItem(link.id, tag.id);
    }

    const hasFolder = Boolean(row.leafCollectionName?.trim());
    if (
      shouldApplyHtmlCollection(options.collectionPolicy, {
        created,
        itemIsUnsorted: itemIsUnsorted(link),
        hasFolder,
      })
    ) {
      const { collection, created: collectionCreated } = await ensureCollection({
        name: row.leafCollectionName!,
      });
      if (collectionCreated) summary.createdCollectionIds.push(collection.id);
      await assignCollectionToItem(link.id, collection.id);
    }
  }
}
