import { normalizeCollectionName } from "@/domain/collection";
import type { Item } from "@/domain/item";
import {
  buildSampleItemSpecs,
  isSampleItemId,
  SAMPLE_TAG_NAME,
  type SampleImageSpec,
  type SampleItemSpec,
  type SampleItemText,
} from "@/domain/sample-items";
import { createCollection, deleteCollections, listCollections } from "./collections";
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
import { createTag, deleteTags, listTags } from "./tags";

export type SampleImageBytes = { bytes: Uint8Array; mimeType: string };

export type AddSampleItemsResult = {
  /** Every sample now in the library. */
  ids: string[];
  /** Samples created by this call; samples already there or brought back from Trash are not counted. */
  created: number;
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

/** Creates one sample with its fixed id and returns its createdAt, or null when another tab created it first. */
async function createSample(spec: SampleItemSpec, now: number, images: Map<string, SampleImageBytes>): Promise<number | null> {
  try {
    if (spec.type === "note") return (await createNote({ title: spec.title, content: spec.content, format: "markdown" }, { id: spec.id, now })).createdAt;
    if (spec.type === "link") return (await createLink({ title: spec.title, url: spec.url }, { id: spec.id, now })).createdAt;
    return (await createImage({ id: spec.id, assets: [images.get(spec.id)!], title: spec.title, caption: spec.caption, sourceFileName: spec.fileName })).createdAt;
  } catch (error) {
    if (isDuplicateKey(error)) return null;
    throw error;
  }
}

async function addSamples(text: SampleItemText, loadImage: (spec: SampleImageSpec) => Promise<SampleImageBytes>): Promise<AddSampleItemsResult> {
  const specs = buildSampleItemSpecs(text);
  const active = new Set((await listItems()).map((item) => item.id));
  const trashed = new Set((await listTrashedItems()).map((item) => item.id));
  const missing = specs.filter((spec) => !active.has(spec.id) && !trashed.has(spec.id));
  // Read every picture before writing anything, so a failed download leaves no half set behind.
  const images = new Map<string, SampleImageBytes>();
  for (const spec of missing) if (spec.type === "image") images.set(spec.id, await loadImage(spec));

  const tag = await createTag({ name: SAMPLE_TAG_NAME });
  const collection = await createCollection({ name: text.collectionName });
  const restoring = specs.filter((spec) => trashed.has(spec.id)).map((spec) => spec.id);
  if (restoring.length) await restoreItems(restoring);

  let created = 0;
  let last = 0;
  for (const spec of specs) {
    if (active.has(spec.id) || trashed.has(spec.id)) continue;
    const createdAt = await createSample(spec, Math.max(Date.now(), last + 1), images);
    if (createdAt === null) continue;
    last = createdAt;
    created += 1;
  }

  // Samples that were already here or came back from Trash get their tag and collection again too.
  for (const spec of specs) {
    await assignTagToItem(spec.id, tag.id);
    if (spec.inCollection) await assignCollectionToItem(spec.id, collection.id);
  }
  return { ids: specs.map((spec) => spec.id), created };
}

/**
 * Adds the sample items, or brings back any that are in Trash. Safe to call twice: a call while one runs gets
 * the same result, and a sample already in the library is never added again. `loadImage` reads a sample
 * picture's bytes.
 */
export function addSampleItems(text: SampleItemText, loadImage: (spec: SampleImageSpec) => Promise<SampleImageBytes>): Promise<AddSampleItemsResult> {
  adding ??= addSamples(text, loadImage).finally(() => { adding = null; });
  return adding;
}

async function removeSamples(collectionName: string): Promise<string[]> {
  const samples = await listSampleItems();
  for (const item of samples) await deleteItem(item.id);

  // Drop the sample tag and collection once only samples used them, so an untouched demo leaves nothing behind.
  const sampleTagIds = new Set(samples.flatMap((item) => item.tagIds));
  const sampleCollectionIds = new Set(samples.flatMap((item) => item.collectionIds));
  const others = [...await listItems(), ...await listTrashedItems()].filter((item) => !isSampleItemId(item.id));
  const usedByOthers = (id: string) => others.some((item) => item.tagIds.includes(id) || item.collectionIds.includes(id));
  const tagIds = (await listTags())
    .filter((tag) => tag.name === SAMPLE_TAG_NAME && sampleTagIds.has(tag.id) && !usedByOthers(tag.id))
    .map((tag) => tag.id);
  const name = normalizeCollectionName(collectionName);
  const collectionIds = (await listCollections())
    .filter((collection) => collection.name === name && sampleCollectionIds.has(collection.id) && !usedByOthers(collection.id))
    .map((collection) => collection.id);
  await deleteTags(tagIds);
  await deleteCollections(collectionIds, "unsorted");
  return samples.map((item) => item.id);
}

/**
 * Moves every sample item to Trash and returns their ids. The sample tag and the collection named
 * `collectionName` go too when no other item uses them. A call while one runs gets the same result.
 */
export function removeSampleItems(collectionName: string): Promise<string[]> {
  removing ??= removeSamples(collectionName).finally(() => { removing = null; });
  return removing;
}
