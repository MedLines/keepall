import { readFile } from "node:fs/promises";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { RETIRED_SAMPLE_ITEM_IDS, SAMPLE_COLLECTION_ID, SAMPLE_ITEM_IDS, SAMPLE_TAG_ID, SAMPLE_TAG_NAME, type SampleItemText } from "@/domain/sample-items";
import { deleteKeepallDatabase } from "./db";
import { assignCollectionToItem, assignTagToItem, createLink, createNote, deleteItem, listItems, listTrashedItems } from "./items";
import { createCollection, listCollections } from "./collections";
import { createTag, listTags } from "./tags";
import { countActiveItems, listItemsCreatedAfter, readLibrarySummary } from "./analytics-items";
import { addSampleItems, listSampleItems, removeSampleItems } from "./sample-items";

const text: SampleItemText = {
  collectionName: "Sample items",
  welcomeTitle: "Welcome", welcomeContent: "Hello **there**",
  checklistTitle: "Try", checklistContent: "- [ ] One",
  greatWaveTitle: "Great Wave", bauhausTitle: "Bauhaus", fallingwaterTitle: "Fallingwater",
  coastTitle: "Coast", landscapeTitle: "Hills", abstractTitle: "Ink", imageCaption: "A sample picture",
  videoTitle: "Silk", videoNote: "By someone", pdfTitle: "Field notes", pdfNote: "A PDF",
};

const MIME: Record<string, string> = { webp: "image/webp", mp4: "video/mp4", pdf: "application/pdf" };
/** Reads the real sample files from public/, as the app fetches them. */
const loadFile = vi.fn(async (path: string) => ({
  bytes: new Uint8Array(await readFile(`public${path}`)),
  mimeType: MIME[path.split(".").pop()!],
}));

beforeEach(async () => {
  loadFile.mockClear();
  await deleteKeepallDatabase();
});

describe("addSampleItems", () => {
  test("adds every kind of item, tagged and mostly in the sample collection, welcome note first", async () => {
    const result = await addSampleItems(text, loadFile);
    expect(result.created).toBe(10);
    const items = await listItems();
    expect(items.map((item) => item.id).sort()).toEqual(Object.values(SAMPLE_ITEM_IDS).sort());
    expect(items[0]).toMatchObject({ id: SAMPLE_ITEM_IDS.welcome, type: "note", format: "markdown", title: "Welcome" });
    const [tag] = await listTags();
    const [collection] = await listCollections();
    expect(tag.name).toBe(SAMPLE_TAG_NAME);
    expect(collection.name).toBe("Sample items");
    expect(items.every((item) => item.tagIds.includes(tag.id))).toBe(true);
    expect(items.map((item) => item.type).sort()).toEqual(["document", "image", "image", "image", "link", "link", "link", "note", "note", "video"]);
    expect(items.filter((item) => item.collectionIds.includes(collection.id)).map((item) => item.type).sort()).toEqual(["document", "image", "image", "link", "link", "note", "video"]);
    expect(items.find((item) => item.id === SAMPLE_ITEM_IDS.video)).toMatchObject({ type: "video", title: "Silk", noteContent: "By someone" });
    expect(items.find((item) => item.id === SAMPLE_ITEM_IDS.pdf)).toMatchObject({ type: "document", format: "pdf", title: "Field notes" });
    // Three pictures, the video with its poster, and the PDF.
    expect(loadFile).toHaveBeenCalledTimes(6);
  });

  test("is idempotent: a double click and a second run never duplicate a sample", async () => {
    const [first, second] = await Promise.all([addSampleItems(text, loadFile), addSampleItems(text, loadFile)]);
    expect(first).toBe(second);
    const again = await addSampleItems(text, loadFile);
    expect(again).toMatchObject({ created: 0, restored: 0 });
    expect(await listItems()).toHaveLength(10);
    expect(await listTags()).toHaveLength(1);
    expect(await listCollections()).toHaveLength(1);
  });

  test("writes nothing when a sample file can't be read", async () => {
    await expect(addSampleItems(text, async () => { throw new Error("offline"); })).rejects.toThrow("offline");
    expect(await listItems()).toEqual([]);
    expect(await listTags()).toEqual([]);
  });

  test("brings samples back from Trash with their tag and collection", async () => {
    await addSampleItems(text, loadFile);
    await removeSampleItems();
    loadFile.mockClear();
    const result = await addSampleItems(text, loadFile);
    expect(result.created).toBe(0);
    expect(loadFile).not.toHaveBeenCalled();
    expect(await listTrashedItems()).toEqual([]);
    const [tag] = await listTags();
    const [collection] = await listCollections();
    const items = await listItems();
    expect(items).toHaveLength(10);
    expect(items.every((item) => item.tagIds.includes(tag.id))).toBe(true);
    expect(items.filter((item) => item.collectionIds.includes(collection.id))).toHaveLength(7);
  });
});

describe("removeSampleItems", () => {
  test("moves every sample to Trash and drops the sample tag and collection", async () => {
    await addSampleItems(text, loadFile);
    const ids = await removeSampleItems();
    expect(ids).toHaveLength(10);
    expect(await listItems()).toEqual([]);
    expect(await listTrashedItems()).toHaveLength(10);
    expect(await listTags()).toEqual([]);
    expect(await listCollections()).toEqual([]);
  });

  test("leaves the visitor's own items, and a tag or collection they also use", async () => {
    await addSampleItems(text, loadFile);
    const own = await createNote({ content: "Mine" });
    await assignTagToItem(own.id, (await createTag({ name: SAMPLE_TAG_NAME })).id);
    await assignCollectionToItem(own.id, (await createCollection({ name: "Sample items" })).id);
    await removeSampleItems();
    expect((await listItems()).map((item) => item.id)).toEqual([own.id]);
    expect(await listTags()).toHaveLength(1);
    expect(await listCollections()).toHaveLength(1);
    expect(await listSampleItems()).toEqual([]);
  });
});

describe("analytics", () => {
  test("samples are not counted as saves or library items", async () => {
    const before = Date.now() - 1;
    await addSampleItems(text, loadFile);
    const own = await createNote({ content: "Mine" });
    expect((await listItemsCreatedAfter(before)).map((item) => item.id)).toEqual([own.id]);
    expect(await countActiveItems()).toBe(1);
    expect(await readLibrarySummary()).toMatchObject({ items: 1, organisedItems: 0 });
  });
});

describe("samples from an earlier version", () => {
  /** A library holding the first release's samples: notes and links under the ids it used, tagged and filed. */
  async function seedRetiredSamples() {
    const tag = await createTag({ name: SAMPLE_TAG_NAME });
    const collection = await createCollection({ name: "Sample items" });
    for (const [index, id] of RETIRED_SAMPLE_ITEM_IDS.entries()) {
      if (index % 2) await createLink({ title: `Old link ${index}`, url: `https://example.com/${index}` }, { id, now: index + 1 });
      else await createNote({ title: `Old note ${index}`, content: "Old sample" }, { id, now: index + 1 });
      await assignTagToItem(id, tag.id);
      await assignCollectionToItem(id, collection.id);
    }
  }

  test("Remove sample items takes them away too", async () => {
    await seedRetiredSamples();
    expect(await listSampleItems()).toHaveLength(RETIRED_SAMPLE_ITEM_IDS.length);
    await removeSampleItems();
    expect(await listItems()).toEqual([]);
    // Nothing records who made that tag and collection, so they stay rather than risk deleting the visitor's own.
    expect(await listTags()).toHaveLength(1);
    expect(await listCollections()).toHaveLength(1);
  });

  test("adding the samples replaces them with the current set", async () => {
    await seedRetiredSamples();
    const result = await addSampleItems(text, loadFile);
    expect(result.created).toBe(10);
    expect((await listItems()).map((item) => item.id).sort()).toEqual(Object.values(SAMPLE_ITEM_IDS).sort());
    expect((await listTrashedItems()).map((item) => item.id).sort()).toEqual([...RETIRED_SAMPLE_ITEM_IDS].sort());
    // The old "sample" tag and "Sample items" collection are reused by name, not duplicated.
    expect(await listTags()).toHaveLength(1);
    expect(await listCollections()).toHaveLength(1);
  });

  test("adding the samples never brings a retired one back from Trash", async () => {
    await seedRetiredSamples();
    for (const id of RETIRED_SAMPLE_ITEM_IDS) await deleteItem(id);
    await addSampleItems(text, loadFile);
    expect((await listItems()).some((item) => RETIRED_SAMPLE_ITEM_IDS.includes(item.id))).toBe(false);
  });

  test("they stay out of analytics", async () => {
    await seedRetiredSamples();
    expect(await countActiveItems()).toBe(0);
  });
});

describe("the sample tag and collection", () => {
  test("a tag and collection the visitor made with the same names are used, then left in place", async () => {
    const tag = await createTag({ name: SAMPLE_TAG_NAME });
    const collection = await createCollection({ name: "Sample items" });
    await addSampleItems(text, loadFile);
    expect((await listItems()).every((item) => item.tagIds.includes(tag.id))).toBe(true);
    await removeSampleItems();
    expect((await listTags()).map((entry) => entry.id)).toEqual([tag.id]);
    expect((await listCollections()).map((entry) => entry.id)).toEqual([collection.id]);
  });

  test("removal finds them by id, after a rename or a change of language", async () => {
    await addSampleItems({ ...text, collectionName: "Exemples" }, loadFile);
    expect((await listCollections()).map((entry) => entry.id)).toEqual([SAMPLE_COLLECTION_ID]);
    expect((await listTags()).map((entry) => entry.id)).toEqual([SAMPLE_TAG_ID]);
    await removeSampleItems();
    expect(await listTags()).toEqual([]);
    expect(await listCollections()).toEqual([]);
  });

  test("a second add, as from another tab, reuses them", async () => {
    await addSampleItems(text, loadFile);
    await removeSampleItems();
    await addSampleItems({ ...text, collectionName: "Ejemplos" }, loadFile);
    await addSampleItems(text, loadFile);
    expect(await listTags()).toHaveLength(1);
    expect(await listCollections()).toHaveLength(1);
  });
});
