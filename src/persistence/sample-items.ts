import type { Item } from "@/domain/item";
import {
  buildSampleItemSpecs,
  isRetiredSampleItemId,
  isSampleItemId,
  SAMPLE_COLLECTION_ID,
  SAMPLE_TAG_ID,
  SAMPLE_TAG_NAME,
  isSampleFileSpec,
  type SampleFileSpec,
  type SampleItemSpec,
  type SampleItemText,
} from "@/domain/sample-items";
import { deleteCollections, ensureCollection, listCollections } from "./collections";
import {
  assignCollectionToItem,
  assignTagToItem,
  createImage,
  createLink,
  createNote,
  deleteItem,
  listItems,
  listTrashedItems,
  restoreItems,
} from "./items";
import { deleteTags, ensureTag, listTags } from "./tags";
import { ignoreAlreadyDeleted } from "./organization-cleanup";
import { createVideo } from "./videos";
import { createDocument } from "./documents";

/** A file Keepall serves, read for a sample. */
export type SampleFile = { bytes: Uint8Array; mimeType: string };
/** Reads the file at a path in Keepall's public folder. */
export type SampleFileLoader = (path: string) => Promise<SampleFile>;
type LoadedFile = { file: SampleFile; poster?: SampleFile };

export type AddSampleItemsResult = {
  /** Every sample now in the library. */
  ids: string[];
  /** Samples created by this call; samples already there or brought back from Trash are not counted. */
  created: number;
  /** Samples this call brought back from Trash. */
  restored: number;
};

let adding: Promise<AddSampleItemsResult> | null = null;
let removing: Promise<string[]> | null = null;

/** True when another tab already wrote the row with this fixed id. */
function isDuplicateKey(error: unknown): boolean {
  return error instanceof Error && error.name === "ConstraintError";
}

/** Active sample items in the library, newest first. */
export async function listSampleItems(): Promise<Item[]> {
  return (await listItems()).filter((item) => isSampleItemId(item.id));
}

async function createFileSample(spec: SampleFileSpec, loaded: LoadedFile): Promise<number> {
  const { file, poster } = loaded;
  if (spec.type === "image") return (await createImage({ id: spec.id, assets: [file], title: spec.title, caption: spec.caption, sourceFileName: spec.fileName })).createdAt;
  if (spec.type === "video") {
    const video = new File([file.bytes as Uint8Array<ArrayBuffer>], spec.fileName, { type: file.mimeType });
    const posterBlob = poster ? new Blob([poster.bytes as Uint8Array<ArrayBuffer>], { type: poster.mimeType }) : null;
    return (await createVideo(video, posterBlob, spec.title, { content: spec.note, format: "plain" }, [], { id: spec.id })).createdAt;
  }
  return (await createDocument({ id: spec.id, fileName: spec.fileName, bytes: file.bytes, title: spec.title, noteContent: spec.note })).createdAt;
}

/** Creates one sample with its fixed id and returns its createdAt, or null when another tab created it first. */
async function createSample(spec: SampleItemSpec, now: number, files: Map<string, LoadedFile>): Promise<number | null> {
  try {
    if (spec.type === "note") return (await createNote({ title: spec.title, content: spec.content, format: "markdown" }, { id: spec.id, now })).createdAt;
    if (spec.type === "link") return (await createLink({ title: spec.title, url: spec.url }, { id: spec.id, now })).createdAt;
    return await createFileSample(spec, files.get(spec.id)!);
  } catch (error) {
    if (isDuplicateKey(error)) return null;
    throw error;
  }
}

async function addSamples(text: SampleItemText, loadFile: SampleFileLoader): Promise<AddSampleItemsResult> {
  const specs = buildSampleItemSpecs(text);
  const activeItems = await listItems();
  const active = new Set(activeItems.map((item) => item.id));
  const retired = activeItems.filter((item) => isRetiredSampleItemId(item.id)).map((item) => item.id);
  const trashed = new Set((await listTrashedItems()).map((item) => item.id));
  const missing = specs.filter((spec) => !active.has(spec.id) && !trashed.has(spec.id));
  // Read every file before writing anything, so a failed download leaves no half set behind.
  const files = new Map<string, LoadedFile>();
  for (const spec of missing.filter(isSampleFileSpec)) {
    files.set(spec.id, { file: await loadFile(spec.path), ...(spec.type === "video" ? { poster: await loadFile(spec.posterPath) } : {}) });
  }

  // Samples from an earlier version give way to the current set.
  for (const id of retired) await deleteItem(id);
  // The sample tag and collection keep their own ids, even after a rename or a change of language.
  const tag = (await listTags()).find((entry) => entry.id === SAMPLE_TAG_ID)
    ?? (await ensureTag({ name: SAMPLE_TAG_NAME }, { id: SAMPLE_TAG_ID })).tag;
  const collection = (await listCollections()).find((entry) => entry.id === SAMPLE_COLLECTION_ID)
    ?? (await ensureCollection({ name: text.collectionName }, { id: SAMPLE_COLLECTION_ID })).collection;
  const restoring = specs.filter((spec) => trashed.has(spec.id)).map((spec) => spec.id);
  if (restoring.length) await restoreItems(restoring);

  let created = 0;
  let last = 0;
  for (const spec of specs) {
    if (active.has(spec.id) || trashed.has(spec.id)) continue;
    const createdAt = await createSample(spec, Math.max(Date.now(), last + 1), files);
    if (createdAt === null) continue;
    last = createdAt;
    created += 1;
  }

  // Samples that were already here or came back from Trash get their tag and collection again too.
  for (const spec of specs) {
    await assignTagToItem(spec.id, tag.id);
    if (spec.inCollection) await assignCollectionToItem(spec.id, collection.id);
  }
  return { ids: specs.map((spec) => spec.id), created, restored: restoring.length };
}

/**
 * Adds the sample items, or brings back any that are in Trash. Safe to call twice: a call while one runs gets
 * the same result, and a sample already in the library is never added again. `loadFile` reads a sample
 * file's bytes.
 */
export function addSampleItems(text: SampleItemText, loadFile: SampleFileLoader): Promise<AddSampleItemsResult> {
  adding ??= addSamples(text, loadFile).finally(() => { adding = null; });
  return adding;
}

async function removeSamples(): Promise<string[]> {
  const samples = await listSampleItems();
  for (const item of samples) await deleteItem(item.id);

  // Drop the sample tag and collection once only samples use them, so an untouched demo leaves nothing behind.
  // Only the ones adding the samples created go; a tag or collection the visitor made keeps its place.
  const others = [...await listItems(), ...await listTrashedItems()].filter((item) => !isSampleItemId(item.id));
  const unused = (id: string) => !others.some((item) => item.tagIds.includes(id) || item.collectionIds.includes(id));
  const tagIds = (await listTags()).filter((tag) => tag.id === SAMPLE_TAG_ID && unused(tag.id)).map((tag) => tag.id);
  const collectionIds = (await listCollections())
    .filter((collection) => collection.id === SAMPLE_COLLECTION_ID && unused(collection.id))
    .map((collection) => collection.id);
  await ignoreAlreadyDeleted(deleteTags(tagIds));
  await ignoreAlreadyDeleted(deleteCollections(collectionIds, "unsorted"));
  return samples.map((item) => item.id);
}

/**
 * Moves every sample item, current or retired, to Trash and returns their ids. The sample tag and collection go
 * too when adding the samples created them and no other item uses them. A call while one runs gets the same result.
 */
export function removeSampleItems(): Promise<string[]> {
  removing ??= removeSamples().finally(() => { removing = null; });
  return removing;
}
