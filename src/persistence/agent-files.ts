// Files agents save. In "suggest" the bytes wait in agentFiles until the user decides; applying saves them through
// the same functions as Add files, so thumbnails, PDF text, and duplicate detection behave the same.
import { describeAgentFile, fileGroups, MAX_CALL_BYTES, MAX_FILES_PER_CALL, type AgentFile } from "@/domain/agent-files";
import { looksLikeMarkdown, restoreFileItem, type ChangeRequest, type FileSaveFailure, type PlannedFileItem, type RecordChange } from "@/domain/agent-changes";
import { AgentToolError } from "@/domain/agent-tools";
import { normalizeCollectionName } from "@/domain/collection";
import { assertPdfBytes, decodeTextDocument } from "@/domain/document";
import { assertLocalImageBytes } from "@/domain/image";
import { normalizeItem, type Item } from "@/domain/item";
import { normalizeTagName } from "@/domain/tag";
import { getDb } from "./db";
import { createDocument } from "./documents";
import { createImage, permanentlyDeleteItem } from "./items";
import { createVideo } from "./videos";

/** A waiting file's bytes, keyed by the file ID its request refers to. Device-local and outside backups. */
export type AgentFileRow = { id: string; requestId: string; name: string; mimeType: string; bytes: Uint8Array; createdAt: number };

type VideoPosterMaker = (file: File) => Promise<Blob>;
let makePoster: VideoPosterMaker | undefined;
/** The browser code that grabs a video's first frame, as Add files does. Without it, videos save without a poster. */
export function registerVideoPosterMaker(maker: VideoPosterMaker) {
  makePoster = maker;
}

function decodeBase64(data: string): Uint8Array {
  const fromBase64 = (Uint8Array as unknown as { fromBase64?: (text: string) => Uint8Array }).fromBase64;
  try {
    if (fromBase64) return fromBase64(data);
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return bytes;
  } catch {
    throw new AgentToolError("A file's data isn't valid base64. Update @keepall/mcp, which sends files for you.");
  }
}

function optionalText(value: unknown, field: string, limit: number) {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw new AgentToolError(`${field} must be text.`);
  const text = value.trim();
  if (text.length > limit) throw new AgentToolError(`${field} is too long. Keep it under ${limit} characters.`);
  return text || undefined;
}

/** Checks the bytes the way the matching create function will, so a bad file fails now rather than at review. */
function checkBytes(file: Omit<AgentFile, "fileId">, bytes: Uint8Array) {
  try {
    if (file.kind === "image") assertLocalImageBytes(bytes, file.mimeType);
    else if (file.format === "pdf") assertPdfBytes(bytes);
    else if (file.kind === "document") decodeTextDocument(bytes);
  } catch (error) {
    throw new AgentToolError(`${file.name}: ${error instanceof Error ? error.message : "this file can't be saved."}`);
  }
}

export type ParsedFiles = { request: Extract<ChangeRequest, { kind: "save_file" }>; payloads: Array<{ fileId: string; bytes: Uint8Array }> };

/**
 * Reads save_file as @keepall/mcp sends it: files as { name, type, data } with base64 data, plus the same
 * optional title, note, format, collection, and tags as save_note. `gallery: true` keeps several images in one item.
 */
export function parseFileArgs(args: Record<string, unknown>, newId: () => string): ParsedFiles {
  const raw = args.files;
  if (!Array.isArray(raw) || !raw.length) throw new AgentToolError("Give at least one file. save_file takes a path or URL; @keepall/mcp reads it and sends the file.");
  if (raw.length > MAX_FILES_PER_CALL) throw new AgentToolError(`Save up to ${MAX_FILES_PER_CALL} files per call.`);
  const files: AgentFile[] = [];
  const payloads: ParsedFiles["payloads"] = [];
  let total = 0;
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") throw new AgentToolError("Each file needs a name and data.");
    const { name, type, data } = entry as Record<string, unknown>;
    if (typeof name !== "string" || typeof data !== "string") throw new AgentToolError("Each file needs a name and data.");
    const bytes = decodeBase64(data);
    total += bytes.byteLength;
    if (total > MAX_CALL_BYTES) throw new AgentToolError("These files are too large together. Save them in separate calls.");
    const described = describeAgentFile({ name, type: typeof type === "string" ? type : "", size: bytes.byteLength });
    checkBytes(described, bytes);
    const fileId = newId();
    files.push({ ...described, fileId });
    payloads.push({ fileId, bytes });
  }
  const gallery = args.gallery === true;
  const groups = fileGroups(files, gallery);
  const tags = Array.isArray(args.tags) ? args.tags : typeof args.tags === "string" ? args.tags.split(",") : [];
  const format = optionalText(args.format, "format", 20)?.toLowerCase();
  if (format && !["markdown", "md", "plain", "text", "txt"].includes(format)) throw new AgentToolError('format must be "markdown" or "plain".');
  const collection = optionalText(args.collection, "collection", 120);
  return {
    request: {
      kind: "save_file", files, gallery, itemIds: groups.map(() => newId()),
      title: optionalText(args.title, "title", 500), note: optionalText(args.note ?? args.caption, "note", 20_000),
      format: format ? (["markdown", "md"].includes(format) ? "markdown" : "plain") : undefined,
      collection: collection && !["unsorted", "none", "no collection"].includes(collection.toLowerCase()) ? normalizeCollectionName(collection) : undefined,
      tags: tags.filter((tag): tag is string => typeof tag === "string").map(normalizeTagName).filter(Boolean),
    },
    payloads,
  };
}

/** Keeps the bytes of a request's files until the user decides. Call inside a transaction that includes agentFiles. */
export async function storePendingFiles(requestId: string, request: ParsedFiles["request"], payloads: ParsedFiles["payloads"]) {
  const now = Date.now();
  const byId = new Map(payloads.map((payload) => [payload.fileId, payload.bytes]));
  await getDb().agentFiles.bulkPut(request.files.map((file) => ({
    id: file.fileId, requestId, name: file.name, mimeType: file.mimeType, bytes: byId.get(file.fileId)!, createdAt: now,
  })));
}

/** A waiting file, for showing it in the review. */
export async function getPendingFile(fileId: string): Promise<AgentFileRow | undefined> {
  return getDb().agentFiles.get(fileId);
}

const REVIEW_LOCK = "keepall-agent-review";
/** Reviews on screen and saves running in this tab. */
let openReviews = 0;

function reviewLocks() {
  return typeof navigator === "undefined" ? undefined : navigator.locks as LockManager | undefined;
}

/**
 * Keeps waiting files until `release`, in every tab: others see it through a Web Lock, which the browser releases if
 * this tab is closed or crashes. Without Web Locks only this tab knows. `held` settles once the lock is there.
 */
function holdFiles() {
  openReviews += 1;
  let finish!: () => void;
  const finished = new Promise<void>((resolve) => { finish = resolve; });
  const locks = reviewLocks();
  let over: Promise<unknown> = finished;
  const held = locks ? new Promise<void>((resolve) => {
    // A refused lock leaves this tab's own count, which must not stop a save.
    over = locks.request(REVIEW_LOCK, { mode: "shared" }, () => { resolve(); return finished; }).catch(() => resolve());
  }) : Promise.resolve();
  const release = async () => {
    openReviews -= 1;
    finish();
    await over;
    await cleanUpReviewedFiles();
  };
  return { held, release };
}

/**
 * Keeps waiting files while a review with an Undo button is on screen, even once its suggestions are all decided.
 * Call the returned function when it closes.
 */
export function holdReviewFiles(): () => void {
  const { release } = holdFiles();
  return () => void release();
}

/** Keeps waiting files while `task` saves some, even if their suggestions are declined meanwhile, in this tab or another. */
export async function whileSavingFiles<T>(task: () => Promise<T>): Promise<T> {
  const { held, release } = holdFiles();
  try {
    await held;
    return await task();
  } finally {
    await release();
  }
}

/**
 * Forgets the waiting files of every review that is over: applied, declined, or decided item by item. Does nothing
 * while a review is on screen or files are being saved, in any tab; whichever it is cleans up when it's over, and the
 * library does when it opens, for one that never got to. Never throws: files left behind go next time.
 */
export async function cleanUpReviewedFiles(): Promise<void> {
  if (openReviews) return;
  const locks = reviewLocks();
  try {
    if (locks) await locks.request(REVIEW_LOCK, { ifAvailable: true }, (lock) => (lock ? deleteReviewedFiles() : undefined));
    else await deleteReviewedFiles();
  } catch {
    // Nothing is lost by keeping them longer.
  }
}

async function deleteReviewedFiles() {
  const db = getDb();
  await db.transaction("rw", db.agentFiles, db.agentProposals, async () => {
    const stored = await db.agentFiles.toCollection().primaryKeys();
    if (!stored.length) return;
    const open = await db.agentProposals.where("status").equals("open").toArray();
    const waiting = new Set(open.flatMap((proposal) => proposal.requests.flatMap((entry) => requestFileIds(entry.request))));
    await db.agentFiles.bulkDelete(stored.filter((id) => !waiting.has(id)));
  });
}

class PendingFileGoneError extends Error {
  constructor() {
    super("The file is no longer waiting in this browser. Ask the agent to save it again.");
  }
}

function saveFailure(name: string, error: unknown): FileSaveFailure {
  if (error instanceof PendingFileGoneError) return { name, code: "not-waiting", reason: error.message };
  if (error instanceof Error) {
    const cause = (error as { code?: unknown }).code;
    return { name, code: "failed", reason: error.message, ...(typeof cause === "string" ? { cause } : {}) };
  }
  return { name, code: "unknown", reason: "Couldn't save this file." };
}

function noteFormat(note: string | undefined, format: "plain" | "markdown" | undefined) {
  if (!note) return undefined;
  return format ?? (looksLikeMarkdown(note) ? "markdown" : "plain");
}

/** Whether an item's original files are all still stored. Counts keys, so a large video isn't read. */
export async function hasOriginals(item: Item): Promise<boolean> {
  const db = getDb();
  if (item.type === "document") return await db.documentAssets.where("id").equals(item.assetId).count() > 0;
  if (item.type === "video") return await db.videoAssets.where("id").equals(item.assetId).count() > 0;
  if (item.type !== "image" || !item.assetIds.length) return false;
  const ids = [...new Set(item.assetIds)];
  return await db.assets.where("id").anyOf(ids).count() === ids.length;
}

/**
 * Takes a file saved before and then undone out of Trash, as the reviewer now wants it. Returns its journal record,
 * whose before-copy is the trashed row, so another Undo puts it back in Trash. "saved" means it's in the library
 * already, "no-original" that its file is gone; neither writes anything.
 */
async function restoreFromTrash(planned: PlannedFileItem): Promise<RecordChange | "saved" | "no-original"> {
  const db = getDb();
  return db.transaction("rw", [db.items, db.assets, db.documentAssets, db.videoAssets, db.collections, db.tags], async () => {
    const row = await db.items.get(planned.item.id);
    if (row && row.deletedAt === undefined) return "saved";
    const before = row && normalizeItem(row);
    if (!before || !await hasOriginals(before)) return "no-original";
    const after = restoreFileItem(before, planned, Date.now());
    for (const id of after.collectionIds) if (!await db.collections.get(id)) throw new Error("The selected collection no longer exists.");
    for (const id of after.tagIds) if (!await db.tags.get(id)) throw new Error("The selected tag no longer exists.");
    await db.items.put(after);
    return { table: "items", id: after.id, before, after };
  });
}

/** Removes a copy that isn't needed after all, with its files. */
async function discardCopy(copy: Item) {
  await getDb().items.put({ ...copy, deletedAt: Date.now() });
  await permanentlyDeleteItem(copy.id);
}

/**
 * Puts a newly saved copy in the place of a trashed one whose file is gone, under the ID the agent was told. The
 * trashed row, and what is left of its files, go in the same transaction. If the item is back in the library
 * already, the new copy goes instead and nothing is returned.
 */
async function replaceTrashed(id: string, copy: Item): Promise<RecordChange | undefined> {
  const db = getDb();
  return db.transaction("rw", [db.items, db.assets, db.thumbnails, db.videoAssets, db.documentAssets, db.collections, db.agentChanges], async () => {
    const row = await db.items.get(id);
    if (row && row.deletedAt === undefined) {
      await discardCopy(copy);
      return undefined;
    }
    // The new copy still holds its files here, so this can't remove one they share.
    if (row) await permanentlyDeleteItem(id);
    const after = { ...copy, id };
    await db.items.delete(copy.id);
    await db.items.add(after);
    return { table: "items", id, before: row ? normalizeItem(row) : null, after } satisfies RecordChange;
  }).catch(async (error: unknown) => {
    await discardCopy(copy);
    throw error;
  });
}

/**
 * Saves planned file items through Add files' create functions, with the IDs the agent was told and the collection
 * and tags the plan resolved (write the plan's records first, so new ones exist). An item saved before and then
 * undone comes back from Trash instead; its waiting bytes may be gone by then. Saving the same item twice returns the
 * saved one, so a retry is safe. Returns journal records for what it created or brought back.
 */
export async function saveFileItems(planned: readonly PlannedFileItem[], bytesFor: (fileId: string) => Promise<Uint8Array | undefined>): Promise<{ records: RecordChange[]; failed: FileSaveFailure[] }> {
  const records: RecordChange[] = [];
  const failed: FileSaveFailure[] = [];
  for (const entry of planned) {
    const { item, files } = entry;
    const names = files.map((file) => file.name).join(", ");
    let inTrash = false;
    try {
      const earlier = await getDb().items.get(item.id);
      // Already saved, by an earlier attempt that finished: nothing more to do.
      if (earlier && earlier.deletedAt === undefined) continue;
      // Saved before, then undone from the review: that copy is in Trash, and stays there unless this save works.
      inTrash = !!earlier;
      if (earlier) {
        const restored = await restoreFromTrash(entry);
        if (restored === "saved") continue;
        if (restored !== "no-original") {
          records.push(restored);
          continue;
        }
      }
      // The trashed copy keeps the item's ID until the new one takes its place.
      const id = earlier ? crypto.randomUUID() : item.id;
      const contents = await Promise.all(files.map(async (file) => {
        const bytes = await bytesFor(file.fileId);
        if (!bytes) throw new PendingFileGoneError();
        return bytes;
      }));
      const organization = { collectionIds: item.collectionIds, tagIds: item.tagIds };
      const format = noteFormat(entry.note, entry.format);
      let saved: Item;
      if (item.type === "image") {
        saved = await createImage({
          id, assets: contents.map((bytes, index) => ({ bytes, mimeType: files[index].mimeType })), sourceFileName: files[0].name,
          caption: entry.note, captionFormat: format, title: entry.title, ...organization,
        });
      } else if (item.type === "document") {
        saved = await createDocument({ id, fileName: files[0].name, bytes: contents[0], title: entry.title, noteContent: entry.note, noteFormat: format, ...organization });
      } else {
        const file = new File([contents[0] as BlobPart], files[0].name, { type: files[0].mimeType });
        const poster = makePoster ? await makePoster(file).catch(() => null) : null;
        saved = await createVideo(file, poster, entry.title, entry.note ? { content: entry.note, format: format ?? "plain" } : undefined, item.collectionIds, { id, tagIds: item.tagIds });
      }
      const record: RecordChange | undefined = earlier ? await replaceTrashed(item.id, saved) : { table: "items", id, before: null, after: saved };
      if (record) records.push(record);
    } catch (error) {
      failed.push({ ...saveFailure(names, error), itemId: item.id, ...(inTrash ? { inTrash } : {}) });
    }
  }
  return { records, failed };
}

/** Reads a waiting file's bytes. */
export async function pendingBytes(fileId: string): Promise<Uint8Array | undefined> {
  const row = await getDb().agentFiles.get(fileId);
  return row ? new Uint8Array(row.bytes) : undefined;
}

/** Every waiting file a request refers to. */
export function requestFileIds(request: ChangeRequest): string[] {
  return request.kind === "save_file" ? request.files.map((file) => file.fileId) : [];
}
