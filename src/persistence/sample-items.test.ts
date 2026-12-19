import { beforeEach, describe, expect, test, vi } from "vitest";
import { SAMPLE_ITEM_IDS, SAMPLE_TAG_NAME, type SampleItemText } from "@/domain/sample-items";
import { deleteKeepallDatabase } from "./db";
import { assignCollectionToItem, assignTagToItem, createNote, listItems, listTrashedItems } from "./items";
import { createCollection, listCollections } from "./collections";
import { createTag, listTags } from "./tags";
import { countActiveItems, listItemsCreatedAfter, readLibrarySummary } from "./analytics-items";
import { addSampleItems, listSampleItems, removeSampleItems } from "./sample-items";

const text: SampleItemText = {
  collectionName: "Sample items",
  welcomeTitle: "Welcome", welcomeContent: "Hello **there**",
  checklistTitle: "Try", checklistContent: "- [ ] One",
  localFirstTitle: "Local-first", indexedDbTitle: "IndexedDB", pkmTitle: "PKM",
  libraryImageTitle: "Library", libraryImageCaption: "A library",
  collectionsImageTitle: "Collections", collectionsImageCaption: "Collections",
};

const loadImage = vi.fn(async () => ({ bytes: new Uint8Array([1, 2, 3]), mimeType: "image/webp" }));

beforeEach(async () => {
  loadImage.mockClear();
  await deleteKeepallDatabase();
});

describe("addSampleItems", () => {
  test("adds seven tagged samples, some in the sample collection, welcome note first", async () => {
    const result = await addSampleItems(text, loadImage);
    expect(result.created).toBe(7);
    const items = await listItems();
    expect(items.map((item) => item.id).sort()).toEqual(Object.values(SAMPLE_ITEM_IDS).sort());
    expect(items[0]).toMatchObject({ id: SAMPLE_ITEM_IDS.welcome, type: "note", format: "markdown", title: "Welcome" });
    const [tag] = await listTags();
    const [collection] = await listCollections();
    expect(tag.name).toBe(SAMPLE_TAG_NAME);
    expect(collection.name).toBe("Sample items");
    expect(items.every((item) => item.tagIds.includes(tag.id))).toBe(true);
    expect(items.filter((item) => item.collectionIds.includes(collection.id)).map((item) => item.type).sort()).toEqual(["image", "link", "link", "note"]);
    expect(items.filter((item) => item.type === "image")).toHaveLength(2);
    expect(loadImage).toHaveBeenCalledTimes(2);
  });

  test("is idempotent: a double click and a second run never duplicate a sample", async () => {
    const [first, second] = await Promise.all([addSampleItems(text, loadImage), addSampleItems(text, loadImage)]);
    expect(first).toBe(second);
    const again = await addSampleItems(text, loadImage);
    expect(again.created).toBe(0);
    expect(await listItems()).toHaveLength(7);
    expect(await listTags()).toHaveLength(1);
    expect(await listCollections()).toHaveLength(1);
  });

  test("writes nothing when a sample picture can't be read", async () => {
    await expect(addSampleItems(text, async () => { throw new Error("offline"); })).rejects.toThrow("offline");
    expect(await listItems()).toEqual([]);
    expect(await listTags()).toEqual([]);
  });

  test("brings samples back from Trash with their tag and collection", async () => {
    await addSampleItems(text, loadImage);
    await removeSampleItems(text.collectionName);
    loadImage.mockClear();
    const result = await addSampleItems(text, loadImage);
    expect(result.created).toBe(0);
    expect(loadImage).not.toHaveBeenCalled();
    expect(await listTrashedItems()).toEqual([]);
    const [tag] = await listTags();
    const [collection] = await listCollections();
    const items = await listItems();
    expect(items).toHaveLength(7);
    expect(items.every((item) => item.tagIds.includes(tag.id))).toBe(true);
    expect(items.filter((item) => item.collectionIds.includes(collection.id))).toHaveLength(4);
  });
});

describe("removeSampleItems", () => {
  test("moves every sample to Trash and drops the sample tag and collection", async () => {
    await addSampleItems(text, loadImage);
    const ids = await removeSampleItems(text.collectionName);
    expect(ids).toHaveLength(7);
    expect(await listItems()).toEqual([]);
    expect(await listTrashedItems()).toHaveLength(7);
    expect(await listTags()).toEqual([]);
    expect(await listCollections()).toEqual([]);
  });

  test("leaves the visitor's own items, and a tag or collection they also use", async () => {
    await addSampleItems(text, loadImage);
    const own = await createNote({ content: "Mine" });
    await assignTagToItem(own.id, (await createTag({ name: SAMPLE_TAG_NAME })).id);
    await assignCollectionToItem(own.id, (await createCollection({ name: "Sample items" })).id);
    await removeSampleItems(text.collectionName);
    expect((await listItems()).map((item) => item.id)).toEqual([own.id]);
    expect(await listTags()).toHaveLength(1);
    expect(await listCollections()).toHaveLength(1);
    expect(await listSampleItems()).toEqual([]);
  });
});

describe("analytics", () => {
  test("samples are not counted as saves or library items", async () => {
    const before = Date.now() - 1;
    await addSampleItems(text, loadImage);
    const own = await createNote({ content: "Mine" });
    expect((await listItemsCreatedAfter(before)).map((item) => item.id)).toEqual([own.id]);
    expect(await countActiveItems()).toBe(1);
    expect(await readLibrarySummary()).toMatchObject({ items: 1, organisedItems: 0 });
  });
});
