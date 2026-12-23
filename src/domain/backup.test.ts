import { describe, expect, test } from "vitest";
import {
  BackupValidationError,
  buildKeepallBackup,
  parseKeepallBackup,
  summarizeBackupContents,
} from "./backup";
import { buildCollection } from "./collection";
import { buildLink } from "./link";
import { buildNote } from "./note";
import { buildTag } from "./tag";
import { buildImage } from "./image";

test("backup counts include Trash in totals and type counts", () => {
  const items = [buildNote({ content: "active" }, { id: "a" }),
    { ...buildLink({ url: "https://example.com" }, { id: "b" }), deletedAt: 12 },
    buildImage({ assetId: "asset", sourceFileName: "photo.png" })];
  expect(summarizeBackupContents(items, 2, 1, 1, 0)).toMatchObject({
    total: 3, active: 2, trash: 1, links: 1, notes: 1, images: 1,
    videos: 0, documents: 0, documentAssets: 0, tags: 2, collections: 1, imageAssets: 1, videoAssets: 0,
  });
});

describe("buildKeepallBackup", () => {
  test("wraps records with format and version", () => {
    const note = buildNote({ content: "hello" }, { id: "n1", now: 1 });
    const backup = buildKeepallBackup({
      items: [note],
      tags: [],
      collections: [],
      exportedAt: 99,
    });

    expect(backup).toEqual({
      format: "keepall",
      version: 7,
      exportedAt: 99,
      items: [note],
      tags: [],
      collections: [],
      assets: [],
      preferences: { pinnedCollectionIds: [] },
    });
  });
});

describe("parseKeepallBackup", () => {
  test("round-trips an untitled image with its original filename separately", () => {
    const image = buildImage({ assetId: "a1", sourceFileName: "abc123.png" });
    const backup = buildKeepallBackup({
      items: [image], tags: [], collections: [],
      assets: [{ id: "a1", mimeType: "image/png", byteLength: 1, dataBase64: "AQ==", createdAt: 1 }],
    });
    expect(parseKeepallBackup(JSON.parse(JSON.stringify(backup))).items).toEqual([image]);
  });

  const tag = buildTag({ name: "design" }, { id: "t1", now: 1 });
  const collection = buildCollection({ name: "Reading" }, { id: "c1", now: 1 });
  const note = {
    ...buildNote({ content: "hello" }, { id: "n1", now: 1 }),
    tagIds: ["t1"],
    collectionIds: ["c1"],
  };

  const valid = buildKeepallBackup({
    items: [note],
    tags: [tag],
    collections: [collection],
    exportedAt: 10,
  });

  test("preserves folder addition time in backups and rejects invalid values", () => {
    const backup = { ...valid, items: [{ ...note, collectionAddedAt: 9 }] };
    expect(parseKeepallBackup(JSON.parse(JSON.stringify(backup))).items[0].collectionAddedAt).toBe(9);
    expect(() => parseKeepallBackup({ ...backup, items: [{ ...note, collectionAddedAt: "bad" }] })).toThrow(/collectionAddedAt/);
  });

  test("accepts a valid versioned backup", () => {
    expect(parseKeepallBackup(valid)).toEqual(valid);
    expect(parseKeepallBackup({ ...valid, version: 3 }).version).toBe(7);
  });

  test("rejects wrong format or a future version", () => {
    expect(() => parseKeepallBackup({ ...valid, format: "other" })).toThrow(
      BackupValidationError,
    );
    expect(() => parseKeepallBackup({ ...valid, version: 99 })).toThrow(
      BackupValidationError,
    );
  });

  test("round-trips Markdown source and leaves legacy notes plain", () => {
    const markdown = buildNote(
      { content: "# Card study\n\n```tsx\nconst x = 1\n```", format: "markdown" },
      { id: "n-md", now: 1 },
    );
    const exported = buildKeepallBackup({
      items: [markdown], tags: [], collections: [], exportedAt: 2,
    });
    expect(parseKeepallBackup(JSON.parse(JSON.stringify(exported))).items[0]).toEqual(markdown);

    const legacy = parseKeepallBackup({
      ...exported,
      version: 2,
      items: [{ ...markdown, format: undefined }],
    });
    expect(legacy.items[0]).not.toHaveProperty("format");
  });

  test("requires each inline note image to exist in the backup", () => {
    const note = buildNote({ content: "Before\n\n![Image](keepall-image:a1)\n\nAfter" });
    const backup = buildKeepallBackup({ items: [note], tags: [], collections: [] });
    expect(() => parseKeepallBackup(backup)).toThrow(/missing image/);
    const complete = { ...backup, assets: [{ id: "a1", mimeType: "image/png", byteLength: 1, dataBase64: "AQ==", createdAt: 1 }] };
    expect(parseKeepallBackup(complete).items[0]).toEqual(note);
  });

  test("round-trips image captions and personal link notes without mixing preview text", () => {
    const image = buildImage({ assetId: "a1", caption: "## Image", captionFormat: "markdown" });
    const link = buildLink({ url: "https://example.com", noteContent: "## Mine", noteFormat: "markdown" });
    link.previewDescription = "Website text";
    const exported = buildKeepallBackup({
      items: [image, link], tags: [], collections: [],
      assets: [{ id: "a1", mimeType: "image/png", byteLength: 1, dataBase64: "AQ==", createdAt: 1 }],
    });
    const [restoredImage, restoredLink] = parseKeepallBackup(JSON.parse(JSON.stringify(exported))).items;
    expect(restoredImage).toMatchObject({ caption: "## Image", captionFormat: "markdown" });
    expect(restoredLink).toMatchObject({ noteContent: "## Mine", noteFormat: "markdown", previewDescription: "Website text" });
  });

  test("round-trips link screenshots and drops ones whose asset is missing", () => {
    const asset = (id: string) => ({ id, mimeType: "image/webp", byteLength: 1, dataBase64: "AQ==", createdAt: 1 });
    const shot = (assetId: string) => ({ assetId, capturedAt: 5, width: 1600, height: 1000 });
    const link = { ...buildLink({ url: "https://studio.example" }, { id: "l1" }), screenshots: [shot("s1"), shot("gone"), shot("s2")], coverAssetId: "s2" };
    const exported = buildKeepallBackup({ items: [link], tags: [], collections: [], assets: [asset("s1"), asset("s2")] });
    const [restored] = parseKeepallBackup(JSON.parse(JSON.stringify(exported))).items;
    expect(restored).toMatchObject({ screenshots: [shot("s1"), shot("s2")], coverAssetId: "s2" });

    const coverLost = { ...link, coverAssetId: "gone" };
    const [withoutCover] = parseKeepallBackup(buildKeepallBackup({ items: [coverLost], tags: [], collections: [], assets: [asset("s1")] })).items;
    expect(withoutCover).toMatchObject({ screenshots: [shot("s1")] });
    expect(withoutCover).not.toHaveProperty("coverAssetId");

    const plain = buildLink({ url: "https://example.com" }, { id: "l2" });
    expect(parseKeepallBackup(buildKeepallBackup({ items: [plain], tags: [], collections: [] })).items[0]).not.toHaveProperty("screenshots");
  });

  test("rejects unknown attached-note formats", () => {
    const link = buildLink({ url: "https://example.com" });
    expect(() => parseKeepallBackup({ ...valid, items: [{ ...link, noteFormat: "html" }] })).toThrow(/note format/);
    const image = buildImage({ assetId: "a1" });
    expect(() => parseKeepallBackup({
      ...valid,
      items: [{ ...image, captionFormat: "html" }],
      assets: [{ id: "a1", mimeType: "image/png", byteLength: 1, dataBase64: "AQ==", createdAt: 1 }],
    })).toThrow(/caption format/);
  });

  test("rejects an unknown note format instead of changing its meaning", () => {
    expect(() => parseKeepallBackup({
      ...valid,
      items: [{ ...note, format: "html" }],
    })).toThrow(/format/);
  });

  test("migrates a version 1 backup to empty collection preferences", () => {
    const withoutPreferences: Record<string, unknown> = { ...valid };
    delete withoutPreferences.preferences;

    expect(
      parseKeepallBackup({ ...withoutPreferences, version: 1 }).preferences,
    ).toEqual({ pinnedCollectionIds: [] });
  });

  test("round-trips ordered pinned collections", () => {
    const second = buildCollection(
      { name: "Second" },
      { id: "c2", now: 2 },
    );
    const backup = buildKeepallBackup({
      items: [],
      tags: [],
      collections: [collection, second],
      preferences: { pinnedCollectionIds: [second.id, collection.id] },
      exportedAt: 10,
    });

    expect(parseKeepallBackup(backup).preferences.pinnedCollectionIds).toEqual([
      second.id,
      collection.id,
    ]);
  });

  test("rejects a pinned collection that is not in the backup", () => {
    expect(() =>
      parseKeepallBackup({
        ...valid,
        preferences: { pinnedCollectionIds: ["missing"] },
      }),
    ).toThrow(/missing collection id/);
  });

  test("rejects duplicate ids", () => {
    expect(() =>
      parseKeepallBackup({
        ...valid,
        tags: [tag, { ...tag, name: "dup" }],
      }),
    ).toThrow(/Duplicate tag id/);
  });

  test("drops references to missing tags and collections and keeps the rest of the item", () => {
    const [restored] = parseKeepallBackup({
      ...valid,
      items: [{ ...note, tagIds: ["missing", "t1"], collectionIds: ["missing"] }],
    }).items;
    expect(restored).toEqual({ ...note, tagIds: ["t1"], collectionIds: [] });
  });

  test("still rejects tag and collection lists that are damaged", () => {
    expect(() => parseKeepallBackup({ ...valid, items: [{ ...note, tagIds: "t1" }] })).toThrow(/tagIds as an array/);
    expect(() => parseKeepallBackup({ ...valid, items: [{ ...note, collectionIds: [7] }] })).toThrow(/invalid collectionIds entry/);
  });

  test("rejects invalid link URLs", () => {
    const link = buildLink(
      { url: "https://example.com" },
      { id: "l1", now: 1 },
    );
    expect(() =>
      parseKeepallBackup({
        ...valid,
        items: [
          {
            ...link,
            url: "javascript:alert(1)",
            tagIds: [],
            collectionIds: [],
          },
        ],
      }),
    ).toThrow(/http or https/);
  });

  test("treats missing tagIds and collectionIds as empty arrays", () => {
    const bareNote = buildNote({ content: "old row" }, { id: "n2", now: 1 });
    const { tagIds: _t, collectionIds: _c, ...withoutOrg } = bareNote;

    const parsed = parseKeepallBackup({
      format: "keepall",
      version: 1,
      exportedAt: 1,
      items: [withoutOrg],
      tags: [],
      collections: [],
    });

    expect(parsed.items[0]?.tagIds).toEqual([]);
    expect(parsed.items[0]?.collectionIds).toEqual([]);
  });

  test("treats missing pinnedItemIds as empty on collections", () => {
    const parsed = parseKeepallBackup({
      format: "keepall",
      version: 1,
      exportedAt: 1,
      items: [],
      tags: [],
      collections: [
        {
          id: "c1",
          name: "Reading",
          createdAt: 1,
        },
      ],
    });
    expect(parsed.collections[0]?.pinnedItemIds).toEqual([]);
  });

  test("round-trips pinnedItemIds on collections", () => {
    const collection = {
      ...buildCollection({ name: "Reading" }, { id: "c1", now: 1 }),
      pinnedItemIds: ["n1", "n2"],
    };
    const note = {
      ...buildNote({ content: "hello" }, { id: "n1", now: 1 }),
      tagIds: [],
      collectionIds: ["c1"],
    };
    const parsed = parseKeepallBackup(
      buildKeepallBackup({
        items: [note],
        tags: [],
        collections: [collection],
        exportedAt: 1,
      }),
    );
    expect(parsed.collections[0]?.pinnedItemIds).toEqual(["n1", "n2"]);
  });
});
