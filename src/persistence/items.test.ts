import Dexie from "dexie";
import { buildVideo } from "@/domain/video";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { buildImage, ImageValidationError } from "@/domain/image";
import { buildLink, LinkValidationError, type LinkItem } from "@/domain/link";
import { buildNote, NoteConflictError, NoteImageMissingError, noteImageAssetIds, NoteValidationError } from "@/domain/note";
import { deleteKeepallDatabase, getDb } from "./db";
import { getAsset } from "./assets";
import { createTag } from "./tags";
import * as thumbnails from "./thumbnails";
import {
  appendImageAssetToItem,
  appendImageAssetsToItem,
  assignTagToItem,
  createImage,
  createLink,
  createOrReuseImage,
  createOrReuseLink,
  createNote,
  clearCollectionsOnItems,
  deleteItem,
  getItem, permanentlyDeleteItem,
  listItems,
  listNotes,
  removeImageAssetAtIndex,
  replaceImageAssetAtIndex,
  saveLinkPreviewResult,
  setLinkPreviewPending,
  updateImage,
  updateLink,
  updateNote,
  saveNoteWithImages,
} from "./items";

describe("items persistence", () => {
  beforeEach(async () => {
    await deleteKeepallDatabase();
  });

  test("createNote stores a note that listNotes returns", async () => {
    const created = await createNote({
      title: "Sketch",
      content: "A persisted note",
    });
    const listed = await listNotes();

    expect(listed).toEqual([created]);
    expect(created.type).toBe("note");
    expect(created.content).toBe("A persisted note");
  });

  test("listNotes returns newest first", async () => {
    await getDb().items.bulkAdd([
      buildNote({ content: "older" }, { id: "old", now: 1 }),
      buildNote({ content: "newer" }, { id: "new", now: 2 }),
    ]);

    expect((await listNotes()).map((note) => note.id)).toEqual(["new", "old"]);
  });

  test("createNote does not write when content is empty", async () => {
    await expect(createNote({ content: "   " })).rejects.toBeInstanceOf(
      NoteValidationError,
    );
    expect(await listNotes()).toEqual([]);
  });

  test("createNote rejects a local image reference without stored bytes", async () => {
    await expect(createNote({ content: "![Image](keepall-image:missing)" }))
      .rejects.toThrow(/image is missing/);
    expect(await listNotes()).toEqual([]);
  });

  test("createLink stores a link that listItems returns with notes", async () => {
    const note = await createNote({ content: "a note" });
    const link = await createLink({ url: "https://example.com" });

    expect(await listItems()).toEqual([link, note]);
  });

  test("createOrReuseLink returns the existing row for the same normalized URL", async () => {
    const first = await createLink({ url: "https://www.example.com/path/" });
    const second = await createOrReuseLink({
      url: "https://example.com/path",
    });

    expect(second.created).toBe(false);
    expect(second.link.id).toBe(first.id);
    expect((await listItems()).filter((item) => item.type === "link")).toHaveLength(
      1,
    );
  });

  test("createOrReuseImage returns the existing single-asset image for the same bytes", async () => {
    const bytes = new Uint8Array([10, 20, 30]);
    const first = await createImage({
      assets: [{ bytes, mimeType: "image/png" }],
    });
    const second = await createOrReuseImage({
      assets: [{ bytes: new Uint8Array([10, 20, 30]), mimeType: "image/png" }],
    });

    expect(second.created).toBe(false);
    expect(second.image.id).toBe(first.id);
    expect((await listItems()).filter((item) => item.type === "image")).toHaveLength(
      1,
    );
  });

  test("deleteItem removes one stored item and leaves the rest", async () => {
    const keep = await createNote({ content: "keep me" });
    const drop = await createNote({ content: "drop me" });

    await deleteItem(drop.id);
    await permanentlyDeleteItem(drop.id);

    expect(await listItems()).toEqual([keep]);
  });

  test("updateNote changes content and keeps id and createdAt", async () => {
    const created = await createNote({ content: "old body" });
    const updated = await updateNote(created.id, { content: "new body" });

    expect(updated.id).toBe(created.id);
    expect(updated.createdAt).toBe(created.createdAt);
    expect(updated.content).toBe("new body");
    expect(updated.updatedAt).toBeGreaterThanOrEqual(created.updatedAt);
    expect(await listItems()).toEqual([updated]);
  });

  test("stores a Markdown note and preserves its format when edited", async () => {
    const source = "# Card study\n\n- [ ] Check dark mode";
    const created = await createNote({ content: source, format: "markdown" });
    expect((await listItems())[0]).toMatchObject({ content: source, format: "markdown" });

    const updated = await updateNote(created.id, { content: `${source}\n`, format: "markdown" });
    expect(updated.content).toBe(`${source}\n`);
    expect(updated.format).toBe("markdown");
    expect((await listItems())[0]).toEqual(updated);

    const plain = await updateNote(created.id, { content: source, format: "plain" });
    expect(plain).not.toHaveProperty("format");
    expect((await listItems())[0]).toEqual(plain);
  });

  test("updateNote does not write empty content", async () => {
    const created = await createNote({ content: "keep" });
    await expect(updateNote(created.id, { content: "   " })).rejects.toBeInstanceOf(
      NoteValidationError,
    );
    expect(await listNotes()).toEqual([created]);
  });

  test("saves an inline image between note paragraphs and removes it with the note", async () => {
    const note = await createNote({ content: "Before\n\nAfter" });
    const saved = await saveNoteWithImages(note.id, {
      content: "Before\n\n![Image](keepall-image:pending-one)\n\nAfter",
      format: "plain",
    }, [{ id: "pending-one", bytes: new Uint8Array([1, 2, 3]), mimeType: "image/png" }]);
    const [assetId] = noteImageAssetIds(saved.content);
    expect(saved.content).toBe(`Before\n\n![Image](keepall-image:${assetId})\n\nAfter`);
    expect(await getAsset(assetId)).toMatchObject({ mimeType: "image/png" });
    await deleteItem(note.id);
    await permanentlyDeleteItem(note.id);
    expect(await getAsset(assetId)).toBeUndefined();
  });

  test("rejects missing inline images without changing the saved note", async () => {
    const note = await createNote({ content: "Before" });
    const save = updateNote(note.id, { content: "![Image](keepall-image:missing)" });
    await expect(save).rejects.toBeInstanceOf(NoteImageMissingError);
    await expect(save).rejects.toMatchObject({ message: expect.stringMatching(/image/i), assetId: "missing" });
    expect((await listNotes())[0]).toEqual(note);
  });

  test("does not delete an image still used by another item", async () => {
    const bytes = new Uint8Array([7, 8, 9]);
    const image = await createImage({ assets: [{ bytes, mimeType: "image/png" }] });
    const note = await createNote({ content: "Shared image" });
    const saved = await saveNoteWithImages(note.id, {
      content: "Shared image\n\n![Image](keepall-image:pending)",
    }, [{ id: "pending", bytes, mimeType: "image/png" }]);
    const assetId = image.assetIds[0]!;
    expect(noteImageAssetIds(saved.content)).toEqual([assetId]);
    await deleteItem(image.id);
    await permanentlyDeleteItem(image.id);
    expect(await getAsset(assetId)).toBeDefined();
    await updateNote(note.id, { content: "No image now" });
    expect(await getAsset(assetId)).toBeUndefined();
  });

  test("a note save based on text that has since changed writes nothing", async () => {
    const opened = await createNote({ content: "- [ ] Milk", format: "markdown" });
    const newer = await saveNoteWithImages(opened.id, { content: "- [ ] Milk\n\n![Image](keepall-image:pending)" },
      [{ id: "pending", bytes: new Uint8Array([4, 5, 6]), mimeType: "image/png" }]);
    const [assetId] = noteImageAssetIds(newer.content);
    await thumbnails.putThumbnail(assetId, new Blob(["thumbnail"]));

    const stale = saveNoteWithImages(opened.id, { content: "- [x] Milk\n\n![Image](keepall-image:mine)" },
      [{ id: "mine", bytes: new Uint8Array([7, 7, 7]), mimeType: "image/png" }], opened);
    await expect(stale).rejects.toBeInstanceOf(NoteConflictError);
    await expect(stale).rejects.toMatchObject({ stored: newer });

    expect(await listNotes()).toEqual([newer]);
    expect(await getDb().assets.toCollection().primaryKeys()).toEqual([assetId]);
    expect(await getDb().thumbnails.toCollection().primaryKeys()).toEqual([assetId]);
  });

  test("a format change since the note was read is a conflict, a tag change is not", async () => {
    const opened = await createNote({ content: "# Plan", format: "markdown" });
    const tag = await createTag({ name: "later" });
    await assignTagToItem(opened.id, tag.id);
    const saved = await saveNoteWithImages(opened.id, { content: "# Plan B" }, [], opened);
    expect(saved).toMatchObject({ content: "# Plan B", format: "markdown", tagIds: [tag.id] });

    await updateNote(opened.id, { content: "# Plan B", format: "plain" });
    await expect(saveNoteWithImages(opened.id, { content: "# Plan C" }, [], saved)).rejects.toBeInstanceOf(NoteConflictError);
    expect((await listNotes())[0]!.content).toBe("# Plan B");
  });

  test("uploads images with a note whose text is unchanged since it was read", async () => {
    const opened = await createNote({ content: "Before" });
    const saved = await saveNoteWithImages(opened.id, { content: "Before\n\n![Image](keepall-image:pending)" },
      [{ id: "pending", bytes: new Uint8Array([1, 2]), mimeType: "image/png" }], opened);
    const [assetId] = noteImageAssetIds(saved.content);
    expect(assetId).not.toBe("pending");
    expect(await getAsset(assetId)).toMatchObject({ mimeType: "image/png" });
  });

  test("updateLink changes url and keeps id and createdAt", async () => {
    const created = await createLink({ url: "https://example.com/old" });
    const updated = await updateLink(created.id, {
      url: "https://example.com/new",
    });

    expect(updated).toMatchObject({ id: created.id, createdAt: created.createdAt, url: "https://example.com/new" });
    expect(await listItems()).toEqual([updated]);
  });

  test("keeps a personal link note separate from fetched preview metadata", async () => {
    const link = await createLink({ url: "https://example.com", noteContent: "## Mine", noteFormat: "markdown" });
    const withPreview = await saveLinkPreviewResult(link.id, { status: "ready", title: "Site title", description: "Website copy", imageUrl: "" });
    expect(withPreview.noteContent).toBe("## Mine");
    const edited = await updateLink(link.id, { url: link.url, noteContent: "## Revised", noteFormat: "markdown" });
    expect(edited).toMatchObject({ previewDescription: "Website copy" });
    expect((await listItems())[0]).toMatchObject({ noteContent: "## Revised", noteFormat: "markdown", previewDescription: "Website copy" });
  });

  test("updateLink without a URL saves the link as a note with the same id and organization", async () => {
    const link = await createLink({ url: "https://example.com/questions", title: "Questions", noteContent: "1. First?\n2. Second?" });
    const db = getDb();
    await db.items.put({ ...link, tagIds: ["t1"], collectionIds: ["c1"], previewAssetId: "preview-asset" } as LinkItem);
    await db.assets.put({ id: "preview-asset", bytes: new Uint8Array([1]), mimeType: "image/png", contentHash: "h", createdAt: 1 } as never);

    const saved = await updateLink(link.id, { url: "  ", title: "Interview questions", noteContent: "1. First?\n2. Second?", noteFormat: "plain" });

    expect(saved).toEqual({
      id: link.id, type: "note", title: "Interview questions", content: "1. First?\n2. Second?",
      tagIds: ["t1"], collectionIds: ["c1"], createdAt: link.createdAt, updatedAt: expect.any(Number),
    });
    expect(await listItems()).toEqual([saved]);
    expect(await db.assets.get("preview-asset")).toBeUndefined();
  });

  test("updateLink without a URL or note keeps the link", async () => {
    const link = await createLink({ url: "https://example.com" });
    await expect(updateLink(link.id, { url: "", noteContent: "  " })).rejects.toBeInstanceOf(LinkValidationError);
    expect(await listItems()).toEqual([link]);
  });

  test("updateLink does not write javascript URLs", async () => {
    const created = await createLink({ url: "https://example.com" });
    await expect(
      updateLink(created.id, { url: "javascript:alert(1)" }),
    ).rejects.toBeInstanceOf(LinkValidationError);
    expect(await listItems()).toEqual([created]);
  });

  test("createLink does not write javascript URLs", async () => {
    await expect(
      createLink({ url: "javascript:alert(1)" }),
    ).rejects.toBeInstanceOf(LinkValidationError);
    expect(await listItems()).toEqual([]);
  });

  test("setLinkPreviewPending and saveLinkPreviewResult update the link row", async () => {
    const created = await createLink({ url: "https://example.com" });
    const pending = await setLinkPreviewPending(created.id);
    expect(pending.previewStatus).toBe("pending");

    const ready = await saveLinkPreviewResult(created.id, {
      status: "ready",
      title: "Example",
      description: "Desc",
      imageUrl: "https://cdn.example.com/i.png",
    });
    expect(ready.previewStatus).toBe("ready");
    expect(ready.previewTitle).toBe("Example");
    expect(ready.previewImageUrl).toBe("https://cdn.example.com/i.png");

    const listed = await listItems();
    expect(listed[0]).toMatchObject({
      id: created.id,
      previewStatus: "ready",
      previewTitle: "Example",
    });
  });

  test("createImage stores bytes and lists the image item", async () => {
    const bytes = new Uint8Array([1, 2, 3, 4]);
    const image = await createImage({
      assets: [{ bytes, mimeType: "image/png" }],
      caption: "UI still",
    });
    expect(image.type).toBe("image");
    expect(image.caption).toBe("UI still");
    const asset = await getAsset(image.assetIds[0]!);
    expect(Array.from(asset?.bytes ?? [])).toEqual([1, 2, 3, 4]);
    expect(await listItems()).toEqual([image]);
  });

  test("createImage stores multiple assets on one item", async () => {
    const image = await createImage({
      assets: [
        { bytes: new Uint8Array([1]), mimeType: "image/png" },
        { bytes: new Uint8Array([2, 3]), mimeType: "image/jpeg" },
      ],
    });
    expect(image.assetIds).toHaveLength(2);
    expect(Array.from((await getAsset(image.assetIds[0]!))?.bytes ?? [])).toEqual(
      [1],
    );
    expect(Array.from((await getAsset(image.assetIds[1]!))?.bytes ?? [])).toEqual(
      [2, 3],
    );
  });

  test("createImage rejects oversize files", async () => {
    await expect(
      createImage({
        assets: [
          {
            bytes: new Uint8Array(20 * 1024 * 1024 + 1),
            mimeType: "image/png",
          },
        ],
      }),
    ).rejects.toBeInstanceOf(ImageValidationError);
  });

  test("deleteItem removes an image asset", async () => {
    const image = await createImage({
      assets: [{ bytes: new Uint8Array([9]), mimeType: "image/jpeg" }],
    });
    await deleteItem(image.id);
    await permanentlyDeleteItem(image.id);
    expect(await getAsset(image.assetIds[0]!)).toBeUndefined();
    expect(await listItems()).toEqual([]);
  });

  test("updateImage changes caption and sourceUrl", async () => {
    const image = await createImage({
      assets: [{ bytes: new Uint8Array([1]), mimeType: "image/png" }],
      caption: "old",
    });
    const updated = await updateImage(image.id, {
      caption: "new",
      sourceUrl: "https://example.com",
    });
    expect(updated.caption).toBe("new");
    expect(updated.sourceUrl).toBe("https://example.com");
    expect(updated.assetIds).toEqual(image.assetIds);
  });

  test("stores the Markdown choice for an image caption", async () => {
    const image = await createImage({ assets: [{ bytes: new Uint8Array([1]), mimeType: "image/png" }], caption: "## Study", captionFormat: "markdown" });
    expect((await listItems())[0]).toMatchObject({ id: image.id, caption: "## Study", captionFormat: "markdown" });
    const plain = await updateImage(image.id, { captionFormat: "plain" });
    expect(plain.captionFormat).toBeUndefined();
  });

  test("appendImageAssetToItem adds a second asset at the end", async () => {
    const image = await createImage({
      assets: [{ bytes: new Uint8Array([1]), mimeType: "image/png" }],
    });
    const updated = await appendImageAssetToItem(image.id, {
      bytes: new Uint8Array([2, 3]),
      mimeType: "image/jpeg",
    });
    expect(updated.assetIds).toHaveLength(2);
    expect(updated.assetIds[0]).toBe(image.assetIds[0]);
    expect(await getAsset(updated.assetIds[1]!)).toMatchObject({
      mimeType: "image/jpeg",
    });
  });

  test("batch append keeps the original gallery and stored records when a later upload is invalid", async () => {
    const image = await createImage({
      assets: [{ bytes: new Uint8Array([1]), mimeType: "image/png" }],
      title: "Original",
    });
    const db = getDb();
    const before = await Promise.all([db.items.toArray(), db.assets.toArray(), db.thumbnails.toArray()]);

    await expect(appendImageAssetsToItem(image.id, [
      { bytes: new Uint8Array([2]), mimeType: "image/png" },
      { bytes: new Uint8Array([3]), mimeType: "text/plain" },
    ])).rejects.toBeInstanceOf(ImageValidationError);

    expect(await Promise.all([db.items.toArray(), db.assets.toArray(), db.thumbnails.toArray()])).toEqual(before);
  });

  test("batch append rolls back earlier assets when the item write fails", async () => {
    const image = await createImage({ assets: [{ bytes: new Uint8Array([1]), mimeType: "image/png" }] });
    const db = getDb();
    await db.thumbnails.put({ assetId: image.assetIds[0]!, blob: new Blob(["original"]) });
    const before = await Promise.all([db.items.toArray(), db.assets.toArray(), db.thumbnails.toArray()]);
    const thumbnail = vi.spyOn(thumbnails, "imageThumbnail").mockResolvedValue(new Blob(["new"]));
    const put = vi.spyOn(db.items, "put").mockRejectedValueOnce(new Error("Storage failed"));
    try {
      await expect(appendImageAssetsToItem(image.id, [
        { bytes: new Uint8Array([2]), mimeType: "image/png" },
        { bytes: new Uint8Array([3]), mimeType: "image/png" },
      ])).rejects.toThrow("Storage failed");
    } finally {
      put.mockRestore();
      thumbnail.mockRestore();
    }
    expect(await Promise.all([db.items.toArray(), db.assets.toArray(), db.thumbnails.toArray()])).toEqual(before);
  });

  test("batch append preserves metadata, file order, and explicit duplicate slides", async () => {
    const image = await createImage({ assets: [{ bytes: new Uint8Array([1]), mimeType: "image/png" }] });
    const edited = await updateImage(image.id, { title: "Edited", caption: "Kept" });
    const updated = await appendImageAssetsToItem(image.id, [
      { bytes: new Uint8Array([2]), mimeType: "image/png" },
      { bytes: new Uint8Array([3]), mimeType: "image/png" },
      { bytes: new Uint8Array([2]), mimeType: "image/png" },
    ]);
    expect(updated).toMatchObject({ id: edited.id, title: "Edited", caption: "Kept" });
    expect(updated.assetIds).toHaveLength(4);
    expect(updated.assetIds[1]).toBe(updated.assetIds[3]);
    expect(Array.from((await getAsset(updated.assetIds[2]!))!.bytes)).toEqual([3]);
    expect((await getDb().assets.toArray())).toHaveLength(3);
    const beforeEmpty = await Promise.all([getDb().items.toArray(), getDb().assets.toArray(), getDb().thumbnails.toArray()]);
    expect(await appendImageAssetsToItem(image.id, [])).toEqual(updated);
    expect(await Promise.all([getDb().items.toArray(), getDb().assets.toArray(), getDb().thumbnails.toArray()])).toEqual(beforeEmpty);
  });

  test("batch append reads the current item after asynchronous preparation", async () => {
    const image = await createImage({ assets: [{ bytes: new Uint8Array([1]), mimeType: "image/png" }] });
    let release!: () => void;
    let entered!: () => void;
    const paused = new Promise<void>((resolve) => { release = resolve; });
    const preparing = new Promise<void>((resolve) => { entered = resolve; });
    const thumbnail = vi.spyOn(thumbnails, "imageThumbnail").mockImplementation(async () => {
      entered();
      await paused;
      return null;
    });
    try {
      const pending = appendImageAssetsToItem(image.id, [{ bytes: new Uint8Array([2]), mimeType: "image/png" }]);
      await preparing;
      await updateImage(image.id, { title: "Edited during upload", caption: "Keep this" });
      release();
      const updated = await pending;
      expect(updated).toMatchObject({ title: "Edited during upload", caption: "Keep this" });
      expect(updated.assetIds).toHaveLength(2);
    } finally {
      release();
      thumbnail.mockRestore();
    }
  });

  test("batch append rejects missing, deleted, and non-image targets without writing assets", async () => {
    const image = await createImage({ assets: [{ bytes: new Uint8Array([1]), mimeType: "image/png" }] });
    const note = await createNote({ content: "A note" });
    const db = getDb();
    const beforeAssets = await db.assets.toArray();
    const upload = [{ bytes: new Uint8Array([2]), mimeType: "image/png" }];
    await expect(appendImageAssetsToItem("missing", upload)).rejects.toThrow("Image not found");
    await expect(appendImageAssetsToItem(note.id, upload)).rejects.toThrow("Image not found");
    await deleteItem(image.id);
    await expect(appendImageAssetsToItem(image.id, upload)).rejects.toThrow("Image not found");
    expect(await db.assets.toArray()).toEqual(beforeAssets);
  });

  test("replaceImageAssetAtIndex swaps one slide and deletes the old asset", async () => {
    const image = await createImage({
      assets: [{ bytes: new Uint8Array([1]), mimeType: "image/png" }],
    });
    await appendImageAssetToItem(image.id, {
      bytes: new Uint8Array([2]),
      mimeType: "image/png",
    });
    const listed = await listItems();
    const withTwo = listed[0];
    if (!withTwo || withTwo.type !== "image") {
      throw new Error("expected image item");
    }
    const oldSecond = withTwo.assetIds[1]!;
    const updated = await replaceImageAssetAtIndex(withTwo.id, 1, {
      bytes: new Uint8Array([9]),
      mimeType: "image/png",
    });
    expect(updated.assetIds[0]).toBe(withTwo.assetIds[0]);
    expect(updated.assetIds[1]).not.toBe(oldSecond);
    expect(await getAsset(oldSecond)).toBeUndefined();
    expect(Array.from((await getAsset(updated.assetIds[1]!))?.bytes ?? [])).toEqual(
      [9],
    );
  });

  test("removeImageAssetAtIndex removes one slide and its unreferenced asset", async () => {
    const image = await createImage({
      assets: [
        { bytes: new Uint8Array([1]), mimeType: "image/png" },
        { bytes: new Uint8Array([2]), mimeType: "image/png" },
      ],
    });
    const removedAssetId = image.assetIds[0]!;

    const updated = await removeImageAssetAtIndex(image.id, 0);

    expect(updated.assetIds).toEqual([image.assetIds[1]]);
    expect(await getAsset(removedAssetId)).toBeUndefined();
  });

  test("removeImageAssetAtIndex keeps an asset referenced by another slide", async () => {
    const image = await createImage({
      assets: [{ bytes: new Uint8Array([1]), mimeType: "image/png" }],
    });
    const withDuplicate = await appendImageAssetToItem(image.id, {
      bytes: new Uint8Array([1]),
      mimeType: "image/png",
    });
    expect(withDuplicate.assetIds[0]).toBe(withDuplicate.assetIds[1]);

    const updated = await removeImageAssetAtIndex(image.id, 0);

    expect(updated.assetIds).toHaveLength(1);
    expect(await getAsset(updated.assetIds[0]!)).toBeDefined();
  });
});


describe("clearCollectionsOnItems", () => {
  beforeEach(async () => { await deleteKeepallDatabase(); });

  test("clears only active memberships once and preserves all other rows and fields", async () => {
    const db = getDb();
    const rows = [
      buildNote({ content: "Note body" }, { id: "note", now: 1 }),
      buildLink({ url: "https://example.com", noteContent: "Personal note" }, { id: "link", now: 1 }),
      buildImage({ assetId: "image-asset", caption: "Caption" }, { id: "image", now: 1 }),
      buildVideo({ assetId: "video-asset", fileName: "clip.mp4" }, { id: "video", now: 1 }),
    ].map(row => ({ ...row, tagIds: ["tag"], collectionIds: ["collection"], collectionAddedAt: 42 }));
    const unsorted = buildNote({ content: "Already unsorted" }, { id: "unsorted", now: 2 });
    const trashed = { ...rows[0], id: "trash", deletedAt: 3 };
    await db.items.bulkAdd([...rows, unsorted, trashed]);
    await db.collections.add({ id: "collection", name: "Reading", createdAt: 1, pinnedItemIds: ["note"] });
    await db.tags.add({ id: "tag", name: "Reference", createdAt: 1 });
    await db.assets.add({ id: "image-asset", mimeType: "image/png", byteLength: 3, bytes: new Uint8Array([1, 2, 3]), contentHash: "image-hash", createdAt: 1 });
    await db.videoAssets.add({ id: "video-asset", mimeType: "video/mp4", byteLength: 3, blob: new Blob(["vid"], { type: "video/mp4" }), createdAt: 1 });
    await db.thumbnails.add({ assetId: "image-asset", blob: new Blob(["thumb"], { type: "image/webp" }) });
    const before = await Promise.all([db.collections.toArray(), db.tags.toArray(), db.assets.toArray(), db.videoAssets.toArray(), db.thumbnails.toArray()]);
    const clock = vi.spyOn(Date, "now").mockReturnValue(99);
    try {
      const ids = rows.map(row => row.id);
      expect(await clearCollectionsOnItems([...ids, "note", "missing", "trash", "unsorted"])).toEqual(ids);
      for (const row of rows) expect(await getItem(row.id)).toEqual({ ...row, collectionIds: [], updatedAt: 99 });
      expect(await db.items.get("trash")).toEqual(trashed);
      expect(await db.items.get("unsorted")).toEqual(unsorted);
      expect(await clearCollectionsOnItems(ids)).toEqual([]);
      expect(await Promise.all([db.collections.toArray(), db.tags.toArray(), db.assets.toArray(), db.videoAssets.toArray(), db.thumbnails.toArray()])).toEqual(before);
    } finally { clock.mockRestore(); }
  });

  test("snapshots caller IDs and clears the latest stored row", async () => {
    const db = getDb();
    const latest = { ...buildNote({ content: "Latest edit" }, { id: "latest", now: 2 }), collectionIds: ["new-collection"], tagIds: ["latest-tag"] };
    const other = { ...latest, id: "other" };
    await db.items.bulkAdd([latest, other]);
    const ids = ["latest"];
    const clearing = clearCollectionsOnItems(ids);
    ids.push("other");
    expect(await clearing).toEqual(["latest"]);
    expect(await db.items.get("latest")).toMatchObject({ content: "Latest edit", tagIds: ["latest-tag"], collectionIds: [] });
    expect(await db.items.get("other")).toEqual(other);
  });

  test("rolls back an earlier successful write when a later write fails", async () => {
    const db = getDb();
    const rows = ["first", "second"].map(id => ({ ...buildNote({ content: id }, { id, now: 1 }), collectionIds: ["collection"] }));
    await db.items.bulkAdd(rows);
    const put = db.items.put.bind(db.items);
    const spy = vi.spyOn(db.items, "put").mockImplementation((...args) => {
      if (args[0].id === "second") return Dexie.Promise.reject(new Error("write failed"));
      return put(...args);
    });
    try {
      await expect(clearCollectionsOnItems(["first", "second"])).rejects.toThrow("write failed");
      expect(spy).toHaveBeenCalledTimes(2);
      expect(await db.items.toArray()).toEqual(rows);
    } finally { spy.mockRestore(); }
  });
});
