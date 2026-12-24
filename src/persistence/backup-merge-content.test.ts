import { Blob as NodeBlob } from "node:buffer";
import { afterEach, describe, expect, test, vi } from "vitest";
import { expectNoDanglingOrOrphanedRows } from "../../test-support/library-integrity";
import type { SavedArticle } from "@/domain/article";
import { buildAsset, hashAssetBytes, type Asset } from "@/domain/asset";
import { buildKeepallBackup } from "@/domain/backup";
import { bytesToBase64 } from "@/domain/backup-encoding";
import type { Collection } from "@/domain/collection";
import type { DocumentAsset, DocumentItem } from "@/domain/document";
import { buildImage, type ImageItem } from "@/domain/image";
import { normalizeItem, type Item } from "@/domain/item";
import { applyLinkEdit, buildLink, type LinkItem } from "@/domain/link";
import { buildNote, type NoteItem } from "@/domain/note";
import type { Tag } from "@/domain/tag";
import { buildVideo, type VideoItem } from "@/domain/video";
import { importKeepallBackupMerge } from "./backup";
import { submitAgentChange, undoAgentChange } from "./agent-changes";
import { exportKeepallArchive, importKeepallArchiveMerge } from "./backup-archive";
import { getDb, type VideoAsset } from "./db";
import { createDocument, getDocumentOriginal, updateDocument } from "./documents";
import { createImage, createLink, createNote, deleteItem, saveNoteWithImages, setLinkPreviewPending, updateLink, updateNote } from "./items";

/** What one library holds. `picture-1` in two libraries has different IDs and the same bytes. */
type Library = { items: Item[]; assets?: Asset[]; videos?: VideoAsset[]; documents?: DocumentAsset[]; tags?: Tag[]; collections?: Collection[] };

const JOIN = "\n\n---\n\n";
const URL = "https://example.com/page";

const bytesOf = (name: string) => new TextEncoder().encode(name);
const nodeBlob = (name: string) => new NodeBlob([bytesOf(name)], { type: "video/mp4" }) as unknown as Blob;

async function picture(name: string, id: string): Promise<Asset> {
  return buildAsset({ mimeType: "image/png", bytes: bytesOf(name), contentHash: await hashAssetBytes(bytesOf(name)) }, { id, now: 1 });
}

async function documentFile(text: string, id: string): Promise<DocumentAsset> {
  const bytes = bytesOf(text);
  return { id, bytes, byteLength: bytes.byteLength, contentHash: await hashAssetBytes(bytes), createdAt: 1 };
}

async function clear() {
  const db = getDb();
  await Promise.all([db.items, db.assets, db.thumbnails, db.videoAssets, db.documentAssets, db.tags, db.collections, db.preferences].map((table) => table.clear()));
}

async function load({ items, assets = [], videos = [], documents = [], tags = [], collections = [] }: Library) {
  const db = getDb();
  await clear();
  await db.items.bulkAdd(items);
  await db.assets.bulkAdd(assets);
  await db.videoAssets.bulkAdd(videos);
  await db.documentAssets.bulkAdd(documents);
  await db.tags.bulkAdd(tags);
  await db.collections.bulkAdd(collections);
}

async function merge({ items, assets = [], videos = [], documents = [], tags = [], collections = [] }: Library, signal?: AbortSignal) {
  const backup = buildKeepallBackup({
    items: items.filter((item) => item.type !== "video" && item.type !== "document"), tags, collections,
    assets: assets.map(({ bytes, ...record }) => ({ ...record, dataBase64: bytesToBase64(bytes) })),
  });
  const { summary } = await importKeepallBackupMerge(JSON.parse(JSON.stringify(backup)), undefined,
    { items: items.filter((item) => item.type === "video"), assets: videos, thumbnails: [] },
    { items: items.filter((item) => item.type === "document"), assets: documents }, undefined, signal);
  return summary;
}

async function storedLibrary() {
  const db = getDb();
  const [items, tags, collections, preferences, documents, assets, videos] = await Promise.all([
    db.items.toArray(), db.tags.toArray(), db.collections.toArray(), db.preferences.toArray(), db.documentAssets.toArray(),
    db.assets.toArray(), db.videoAssets.toCollection().primaryKeys(),
  ]);
  return { items, tags, collections, preferences, documents, assets, videos };
}

/** Merging the same backup again must change nothing. */
async function expectSecondMergeChangesNothing(incoming: Library) {
  const before = await storedLibrary();
  expect(await merge(incoming)).toEqual({ added: 0, updated: 0, unchanged: incoming.items.length, addedLinkIds: [] });
  expect(await storedLibrary()).toEqual(before);
}

async function getItem<T extends Item["type"]>(id: string, type: T) {
  const item = await getDb().items.get(id);
  if (item?.type !== type) throw new Error(`Expected ${type} ${id}`);
  return item as Extract<Item, { type: T }>;
}

afterEach(async () => {
  vi.restoreAllMocks();
  await expectNoDanglingOrOrphanedRows();
});

type Side = "local" | "incoming";
type Copy = { side: Side; text: string; updatedAt: number; deletedAt?: number };
type Kind = { name: string; sameId: boolean; build: (copy: Copy) => Promise<Library>; textOf: (item: Item) => string };

const idFor = (side: Side, sameId: boolean) => sameId ? "same-id" : `${side}-id`;
const trashed = (deletedAt?: number) => deletedAt === undefined ? {} : { deletedAt };
const linkKind = (name: string, sameId: boolean, url: (side: Side) => string): Kind => ({
  name, sameId,
  build: async ({ side, text, updatedAt, deletedAt }) => ({
    items: [{ ...buildLink({ url: url(side), noteContent: text }, { id: idFor(side, sameId), now: updatedAt }), ...trashed(deletedAt) }],
  }),
  textOf: (item) => (item as LinkItem).noteContent ?? "",
});
const imageKind = (name: string, sameId: boolean, file: (side: Side) => string): Kind => ({
  name, sameId,
  build: async ({ side, text, updatedAt, deletedAt }) => ({
    items: [{ ...buildImage({ assetId: `${side}-picture`, caption: text }, { id: idFor(side, sameId), now: updatedAt }), ...trashed(deletedAt) }],
    assets: [await picture(file(side), `${side}-picture`)],
  }),
  textOf: (item) => (item as ImageItem).caption,
});

const kinds: Kind[] = [
  {
    name: "note by ID", sameId: true,
    build: async ({ text, updatedAt, deletedAt }) => ({ items: [{ ...buildNote({ content: text || "placeholder" }, { id: "same-id", now: updatedAt }), ...trashed(deletedAt) }] }),
    textOf: (item) => (item as NoteItem).content,
  },
  linkKind("link by ID", true, (side) => `https://example.com/${side}`),
  linkKind("link by address", false, (side) => side === "local" ? URL : `${URL}/`),
  imageKind("image by ID", true, (side) => side),
  imageKind("image by files", false, () => "one picture"),
  {
    name: "video by ID", sameId: true,
    build: async ({ side, text, updatedAt, deletedAt }) => ({
      items: [{ ...buildVideo({ assetId: `${side}-video`, fileName: "clip.mp4", noteContent: text }, { id: "same-id", now: updatedAt }), ...trashed(deletedAt) }],
      videos: [{ id: `${side}-video`, mimeType: "video/mp4", byteLength: 4, blob: nodeBlob("clip"), createdAt: 1 }],
    }),
    textOf: (item) => (item as VideoItem).noteContent,
  },
  {
    name: "document by ID", sameId: true,
    build: async ({ side, text, updatedAt, deletedAt }) => ({
      items: [{
        id: "same-id", type: "document", format: "markdown", title: "Doc", sourceFileName: "doc.md", assetId: `${side}-doc`,
        noteContent: text, tagIds: [], collectionIds: [], createdAt: updatedAt, updatedAt, ...trashed(deletedAt),
      }],
      documents: [await documentFile("One file", `${side}-doc`)],
    }),
    textOf: (item) => (item as DocumentItem).noteContent,
  },
];

const newerSides = ["local", "incoming", "equal"] as const;
const trashStates = ["none", "local", "incoming", "both"] as const;
// Each pair is [local text, incoming text]. `expected` is given the newer side; an equal date counts as local newer.
const texts: { name: string; local: string; incoming: string; expected: (newer: Side) => string }[] = [
  { name: "different texts", local: "Mine", incoming: "Theirs", expected: (newer) => newer === "local" ? `Mine${JOIN}Theirs` : `Theirs${JOIN}Mine` },
  { name: "the same text", local: "Shared", incoming: "Shared", expected: () => "Shared" },
  { name: "the local text holds the other", local: "Shared, and more", incoming: "Shared", expected: () => "Shared, and more" },
  { name: "the incoming text holds the other", local: "Shared", incoming: "Shared, and more", expected: () => "Shared, and more" },
  { name: "only the local text", local: "Mine", incoming: "", expected: () => "Mine" },
  { name: "only the incoming text", local: "", incoming: "Theirs", expected: () => "Theirs" },
  { name: "no text", local: "", incoming: "", expected: () => "" },
];
const cells = kinds.flatMap((kind) => newerSides.flatMap((newer) => trashStates.map((trash) => ({ kind, newer, trash, name: `${kind.name}, newer: ${newer}, Trash: ${trash}` }))));

describe("written text", () => {
  test.each(cells)("$name", async ({ kind, newer, trash }) => {
    const winner: Side = newer === "incoming" ? "incoming" : "local";
    const deletedAt = (side: Side) => trash === side || trash === "both" ? 5 : undefined;
    // A note always has text, so the cells with an empty side do not exist for it.
    for (const cell of texts.filter((text) => kind.name !== "note by ID" || (text.local && text.incoming))) {
      const local = await kind.build({ side: "local", text: cell.local, updatedAt: newer === "local" ? 20 : 10, deletedAt: deletedAt("local") });
      const incoming = await kind.build({ side: "incoming", text: cell.incoming, updatedAt: newer === "incoming" ? 20 : 10, deletedAt: deletedAt("incoming") });
      await load(local);
      await merge(incoming);
      const items = await getDb().items.toArray();
      if (!kind.sameId && trash !== "none") {
        // Without the same ID, a copy in Trash is another item: both stay as they were.
        expect(items.map((item) => [item.id, kind.textOf(item), item.deletedAt]), cell.name).toEqual([
          ["incoming-id", cell.incoming, deletedAt("incoming")], ["local-id", cell.local, deletedAt("local")],
        ]);
      } else {
        expect(items.map((item) => [item.id, kind.textOf(item)]), cell.name).toEqual([[idFor("local", kind.sameId), cell.expected(winner)]]);
        expect(items[0].updatedAt, cell.name).toBeGreaterThanOrEqual(10);
        // A video keeps its local Trash state; for other items the newer side decides.
        expect(items[0].deletedAt, cell.name).toBe(deletedAt(kind.name === "video by ID" ? "local" : winner));
      }
      await expectNoDanglingOrOrphanedRows();
      await expectSecondMergeChangesNothing(incoming);
    }
  });

  test("a note's pictures count as the same in both libraries, and stay with their text", async () => {
    const note = (content: string, now: number) => buildNote({ content, format: "markdown" }, { id: "note", now });
    const local: Library = { items: [note("Look\n\n![Image](keepall-image:here-1)", 10)], assets: [await picture("one", "here-1")] };
    const same: Library = { items: [note("Look\n\n![Image](keepall-image:there-1)", 20)], assets: [await picture("one", "there-1")] };
    await load(local);
    await merge(same);
    expect(await getItem("note", "note")).toMatchObject({ content: "Look\n\n![Image](keepall-image:here-1)" });

    const other: Library = { items: [note("Another\n\n![Image](keepall-image:there-2)", 30)], assets: [await picture("two", "there-2")] };
    await merge(other);
    const two = (await getDb().assets.toArray()).find((asset) => asset.id !== "here-1")!;
    expect(await getItem("note", "note")).toMatchObject({
      content: `Another\n\n![Image](keepall-image:${two.id})${JOIN}Look\n\n![Image](keepall-image:here-1)`,
    });
    await expectSecondMergeChangesNothing(other);
  });

  test.each(["local", "incoming"] as const)("a merge puts back an original that went missing here (newer: %s)", async (newer) => {
    const lost = await picture("one", crypto.randomUUID());
    const note = (now: number) => buildNote({ content: `Look\n\n![Image](keepall-image:${lost.id})` }, { id: "note", now });
    const image = (now: number) => buildImage({ assetId: lost.id }, { id: "image", now });
    await load({ items: [note(newer === "local" ? 20 : 10), image(newer === "local" ? 20 : 10)] });
    const items = [note(newer === "local" ? 10 : 20), image(newer === "local" ? 10 : 20)];
    await merge({ items, assets: [lost] });
    expect(await getItem("note", "note")).toMatchObject({ content: items[0].type === "note" && items[0].content });
    expect(await getItem("image", "image")).toMatchObject({ assetIds: [lost.id] });
  });

  test("a plain note under a Markdown one makes the whole note Markdown", async () => {
    await load({ items: [buildLink({ url: URL, noteContent: "Plain" }, { id: "link", now: 20 })] });
    await merge({ items: [buildLink({ url: URL, noteContent: "- List", noteFormat: "markdown" }, { id: "link", now: 10 })] });
    expect(await getItem("link", "link")).toMatchObject({ noteContent: `Plain${JOIN}- List`, noteFormat: "markdown" });
  });
});

/** What a device holds now, as a backup another device can merge. */
async function takeLibrary(): Promise<Library> {
  const db = getDb();
  const [items, assets, videos, documents, tags, collections] = await Promise.all([
    db.items.toArray(), db.assets.toArray(), db.videoAssets.toArray(), db.documentAssets.toArray(), db.tags.toArray(), db.collections.toArray(),
  ]);
  return { items, assets, videos, documents, tags, collections };
}

describe("devices that keep editing and merging", () => {
  const sections = (library: Library) => (library.items[0] as NoteItem).content.split(JOIN);
  const start = (text: string, now: number): Library => ({ items: [buildNote({ content: `${text}\n\nThe rest of the note.` }, { id: "note", now })] });
  async function on(device: Library, change: () => Promise<unknown>): Promise<Library> {
    await load(device);
    await change();
    return takeLibrary();
  }
  const editFirstLine = (device: Library, line: string) =>
    on(device, () => updateNote("note", { content: sections(device).join(JOIN).replace(/^.*/, line) }));

  test.each([
    { name: "two devices, both ways", devices: 2, bothWays: true },
    { name: "two devices, one way per round", devices: 2, bothWays: false },
    { name: "three devices in a ring", devices: 3, bothWays: true },
  ])("a joined note never holds a text twice: $name", async ({ devices, bothWays }) => {
    let library = Array.from({ length: devices }, (_, index) => start(`Device ${index}`, index + 1));
    for (let round = 0; round < 6; round += 1) {
      for (const [index, device] of library.entries()) library[index] = await editFirstLine(device, `Round ${round}, device ${index}`);
      const before = [...library];
      library = [];
      for (const [index, device] of before.entries()) {
        const other = before[(index + 1) % devices];
        library.push(bothWays || round % devices === index ? await on(device, () => merge(other)) : device);
      }
      for (const device of library) expect(sections(device).length).toBe(new Set(sections(device)).size);
    }
  });
});

describe("links", () => {
  const article = (text: string, capturedAt: number, assetId?: string): SavedArticle => ({
    title: "Story", text, sourceUrl: URL, capturedAt,
    content: [{ tag: "p", children: [{ text }] }, ...(assetId ? [{ tag: "img" as const, children: [], alt: "", assetId }] : [])],
  });
  const linkWith = (side: Side, saved: { text: string; capturedAt: number } | null, updatedAt: number, deletedAt?: number): LinkItem => ({
    ...buildLink({ url: URL }, { id: "link", now: updatedAt }), ...trashed(deletedAt),
    ...(saved ? { article: article(saved.text, saved.capturedAt, `${side}-picture`) } : {}),
  });

  test.each(newerSides.flatMap((newer) => trashStates.map((trash) => ({ newer, trash }))))("articles, newer: $newer, Trash: $trash", async ({ newer, trash }) => {
    const mine = { text: "Mine", capturedAt: 1 };
    const theirs = { text: "Theirs", capturedAt: 1 };
    const cases = [
      { local: mine, incoming: null, kept: "Mine" },
      { local: null, incoming: theirs, kept: "Theirs" },
      { local: { ...mine, capturedAt: 2 }, incoming: theirs, kept: "Mine" },
      { local: mine, incoming: { ...theirs, capturedAt: 2 }, kept: "Theirs" },
      { local: mine, incoming: theirs, kept: newer === "incoming" ? "Theirs" : "Mine" },
      { local: null, incoming: null, kept: undefined },
    ];
    for (const cell of cases) {
      const library = async (side: Side): Promise<Library> => ({
        items: [linkWith(side, cell[side], newer === side ? 20 : 10, trash === side || trash === "both" ? 5 : undefined)],
        assets: cell[side] ? [await picture(`${side} illustration`, `${side}-picture`)] : [],
      });
      const incoming = await library("incoming");
      await load(await library("local"));
      await merge(incoming);
      expect((await getItem("link", "link")).article?.text).toBe(cell.kept);
      // Only the kept article's picture stays.
      expect((await getDb().assets.toArray()).map((asset) => new TextDecoder().decode(asset.bytes)))
        .toEqual(cell.kept ? [cell.kept === "Mine" ? "local illustration" : "incoming illustration"] : []);
      await expectNoDanglingOrOrphanedRows();
      await expectSecondMergeChangesNothing(incoming);
    }
  });

  test("a picture an article shares with another item survives when the article is replaced", async () => {
    const shared = await picture("shared", "local-picture");
    await load({
      items: [linkWith("local", { text: "Mine", capturedAt: 1 }, 10), buildImage({ assetId: shared.id }, { id: "image", now: 1 })],
      assets: [shared],
    });
    await merge({ items: [linkWith("incoming", { text: "Theirs", capturedAt: 2 }, 20)], assets: [await picture("new", "incoming-picture")] });
    expect((await getItem("link", "link")).article?.text).toBe("Theirs");
    expect(await getDb().assets.get(shared.id)).toBeDefined();
  });

  describe("a copy whose address was edited", () => {
    const shot = (assetId: string) => ({ assetId, capturedAt: 1, width: 2, height: 2 });
    // The older copy's article is the one captured last, so the dates alone would keep it.
    const captured = (url: string, name: string, now: number): LinkItem => ({
      ...buildLink({ url }, { id: "link", now }), article: article(name, 100 - now, `${name}-picture`), screenshots: [shot(`${name}-shot`)], coverAssetId: `${name}-shot`,
    });
    const pictures = (name: string) => Promise.all([`${name}-picture`, `${name}-shot`].map((file) => picture(file, file)));
    /** Merged pictures get IDs of their own, so they are named by their bytes. */
    const storedNames = async () => new Map((await getDb().assets.toArray()).map((asset) => [asset.id, new TextDecoder().decode(asset.bytes)]));
    const cases = [["edited", "local"], ["edited", "incoming"], ["old", "local"], ["old", "incoming"]] as const;

    test.each(cases)("keeps only the captures of the page it shows (newer: %s, %s)", async (newer, side) => {
      for (const recaptured of [false, true]) {
        const [oldTime, editTime] = newer === "edited" ? [10, 20] : [20, 10];
        const old: Library = { items: [captured(URL, "old", oldTime)], assets: await pictures("old") };
        const moved = "https://example.com/moved";
        const edited: Library = recaptured
          ? { items: [captured(moved, "edited", editTime)], assets: await pictures("edited") }
          : { items: [applyLinkEdit(old.items[0] as LinkItem, { url: moved }, { now: editTime })] };
        const [first, second] = newer === "edited" ? [edited, old] : [old, edited];
        const [local, incoming] = side === "local" ? [first, second] : [second, first];
        await load(local);
        await merge(incoming);
        const link = await getItem("link", "link");
        const names = await storedNames();
        const shown = newer === "edited" ? recaptured ? "edited" : undefined : "old";
        expect([link.url, link.article?.text, link.screenshots?.map((one) => names.get(one.assetId)), names.get(link.coverAssetId ?? "")])
          .toEqual([newer === "edited" ? moved : URL, shown, shown && [`${shown}-shot`], shown && `${shown}-shot`]);
        expect([...names.values()].sort()).toEqual(shown ? [`${shown}-picture`, `${shown}-shot`] : []);
        await expectNoDanglingOrOrphanedRows();
        await expectSecondMergeChangesNothing(incoming);
      }
    });

    test.each(["local", "incoming"] as const)("still gets the other copy's captures when it is the same page (newer: %s)", async (newer) => {
      const old: Library = { items: [captured(URL, "old", 10)], assets: await pictures("old") };
      const edited: Library = { items: [applyLinkEdit(old.items[0] as LinkItem, { url: "https://www.example.com/page/" }, { now: 20 })] };
      const [local, incoming] = newer === "local" ? [edited, old] : [old, edited];
      await load(local);
      await merge(incoming);
      const link = await getItem("link", "link");
      const names = await storedNames();
      expect([link.article?.text, link.screenshots?.map((one) => names.get(one.assetId))]).toEqual(["old", ["old-shot"]]);
      await expectSecondMergeChangesNothing(incoming);
    });
  });

  test.each(["local", "incoming"] as const)("a copy whose preview was being fetched again keeps the other side's image (newer: %s)", async (newer) => {
    const ready = (updatedAt: number): Library["items"] => [{
      ...buildLink({ url: URL }, { id: "link", now: updatedAt }), previewStatus: "ready", previewTitle: "Title", previewImageUrl: "https://example.com/i.png", previewAssetId: "preview",
    }];
    const pending = (updatedAt: number): Library["items"] => [{ ...buildLink({ url: URL }, { id: "link", now: updatedAt }), previewStatus: "pending", previewAttemptedAt: updatedAt }];
    const withImage: Library = { items: ready(10), assets: [await picture("preview", "preview")] };
    const without: Library = { items: pending(20) };
    await load(newer === "local" ? without : withImage);
    const incoming = newer === "local" ? withImage : without;
    await merge(incoming);
    const link = await getItem("link", "link");
    expect(link).toMatchObject({ previewStatus: "ready", previewTitle: "Title", updatedAt: 20 });
    expect(link.previewAssetId).toBeTruthy();
    await expectSecondMergeChangesNothing(incoming);
  });

  test("a preview the newer copy replaced leaves no unused image", async () => {
    const link = (previewAssetId: string, now: number): LinkItem => ({ ...buildLink({ url: URL }, { id: "link", now }), previewStatus: "ready", previewAssetId });
    await load({ items: [link("old", 10)], assets: [await picture("old", "old")] });
    await merge({ items: [link("new", 20)], assets: [await picture("new", "new")] });
    expect(await getDb().assets.count()).toBe(1);
    await load({ items: [link("new", 20)], assets: [await picture("new", "new")] });
    await merge({ items: [link("old", 10)], assets: [await picture("old", "old")] });
    expect((await getDb().assets.toArray()).map((asset) => asset.id)).toEqual(["new"]);
  });

  test.each([
    { newer: "local", at: "address" }, { newer: "incoming", at: "address" }, { newer: "local", at: "ID" }, { newer: "incoming", at: "ID" },
  ] as const)("empty fields of a newer copy (newer: $newer, matched by $at)", async ({ newer, at }) => {
    const shot = (assetId: string) => ({ assetId, capturedAt: 1, width: 2, height: 2 });
    const older: LinkItem = {
      ...buildLink({ url: URL, title: "My own title" }, { id: "first", now: 10 }),
      collectionIds: ["reading"], collectionAddedAt: 7, screenshots: [shot("one"), shot("two")], coverAssetId: "two",
    } as LinkItem;
    const full: Library = {
      items: [older], assets: [await picture("one", "one"), await picture("two", "two")],
      collections: [{ id: "reading", name: "Reading", createdAt: 1, pinnedItemIds: [] }],
    };
    // The newer copy has one of the same pictures under another ID.
    const empty: Library = {
      items: [{ ...buildLink({ url: URL }, { id: at === "ID" ? "first" : "second", now: 20 }), screenshots: [shot("again")] }],
      assets: [await picture("two", "again")],
    };
    await load(newer === "local" ? empty : full);
    const incoming = newer === "local" ? full : empty;
    await merge(incoming);
    const [link] = await getDb().items.toArray() as LinkItem[];
    const cover = link.coverAssetId && new TextDecoder().decode((await getDb().assets.get(link.coverAssetId))?.bytes);
    const collection = link.collectionIds[0] && (await getDb().collections.get(link.collectionIds[0]))?.name;
    // Two copies saved separately know nothing of each other; one item's newer copy was cleared on purpose.
    expect([link.title, collection, cover]).toEqual(at === "address" ? ["My own title", "Reading", "two"] : ["", undefined, undefined]);
    if (at === "address") expect(link).toMatchObject({ collectionAddedAt: 7 });
    expect(link.updatedAt).toBe(20);
    await expectSecondMergeChangesNothing(incoming);
  });

  test("a title and collection of a newer copy with the same address still win", async () => {
    await load({ items: [{ ...buildLink({ url: URL, title: "Old" }, { id: "first", now: 10 }), collectionIds: ["a"] }], collections: [{ id: "a", name: "A", createdAt: 1, pinnedItemIds: [] }] });
    await merge({ items: [{ ...buildLink({ url: URL, title: "New" }, { id: "second", now: 20 }), collectionIds: ["b"] }], collections: [{ id: "b", name: "B", createdAt: 1, pinnedItemIds: [] }] });
    const link = await getItem("first", "link");
    expect([link.title, (await getDb().collections.get(link.collectionIds[0]))?.name]).toEqual(["New", "B"]);
  });

  test("an address match does not follow a link whose address or Trash state the same backup changes", async () => {
    await load({ items: [buildLink({ url: URL, noteContent: "Mine" }, { id: "local", now: 10 })] });
    const incoming: Library = { items: [
      buildLink({ url: URL, noteContent: "Current" }, { id: "again", now: 30 }),
      buildLink({ url: "https://example.com/moved", noteContent: "Mine" }, { id: "local", now: 20 }),
    ] };
    await merge(incoming);
    expect(await getItem("local", "link")).toMatchObject({ url: "https://example.com/moved", noteContent: "Mine" });
    expect(await getItem("again", "link")).toMatchObject({ url: URL, noteContent: "Current" });
    await expectSecondMergeChangesNothing(incoming);

    await load({ items: [buildLink({ url: URL, noteContent: "Mine" }, { id: "local", now: 10 })] });
    const replaced: Library = { items: [incoming.items[0], { ...buildLink({ url: URL }, { id: "local", now: 40 }), deletedAt: 40 }] };
    await merge(replaced);
    expect((await getItem("again", "link")).deletedAt).toBeUndefined();
    expect(await getItem("local", "link")).toMatchObject({ deletedAt: 40, noteContent: "Mine" });
    await expectSecondMergeChangesNothing(replaced);
  });

  test.each([undefined, 7])("a link that became a note here stays a note, and its link copy is added once (deletedAt %s)", async (deletedAt) => {
    const link = await createLink({ url: URL, noteContent: "Why I kept this" });
    const note = await updateLink(link.id, { url: "" });
    const local: Library = { items: [note] };
    const incoming: Library = { items: [{ ...link, ...trashed(deletedAt) }] };
    await merge(incoming);
    const [added] = (await getDb().items.toArray()).filter((item) => item.id !== note.id);
    expect(normalizeItem((await getDb().items.get(note.id))!)).toEqual(note);
    expect(added).toMatchObject({ type: "link", url: URL, noteContent: "Why I kept this" });
    await expectSecondMergeChangesNothing(incoming);

    // The other way round, then back: each library ends with one link and one note.
    const merged: Library = { items: await getDb().items.toArray() };
    await load(incoming);
    await merge(local);
    await expectSecondMergeChangesNothing(local);
    const other: Library = { items: await getDb().items.toArray() };
    expect(other.items.map((item) => item.type).sort()).toEqual(["link", "note"]);
    await load(merged);
    await merge(other);
    expect(await getDb().items.count()).toBe(2);
  });
});

describe("galleries", () => {
  const gallery = (side: Side, names: string[], updatedAt: number, deletedAt?: number): ImageItem => ({
    ...buildImage({ assetId: "x" }, { id: "gallery", now: updatedAt }), ...trashed(deletedAt),
    assetIds: names.map((name) => `${side}-${name}`),
    analysis: names.map((name) => ({ assetId: `${side}-${name}`, ocr: { text: name, confidence: 90, language: "eng", extractedAt: 1 } })),
  });
  const pictures = (side: Side, names: string[]) => Promise.all(names.map((name) => picture(name, `${side}-${name}`)));
  async function storedNames() {
    const item = await getItem("gallery", "image");
    const names = new Map((await getDb().assets.toArray()).map((asset) => [asset.id, new TextDecoder().decode(asset.bytes)]));
    // Recognized text is the picture's name, so this also shows that analysis followed its picture.
    expect(item.analysis?.map((entry) => [names.get(entry.assetId), entry.ocr?.text])).toEqual(item.assetIds.map((id) => [names.get(id), names.get(id)]));
    return item.assetIds.map((id) => names.get(id));
  }

  test.each(newerSides.flatMap((newer) => trashStates.map((trash) => ({ newer, trash }))))("same ID, newer: $newer, Trash: $trash", async ({ newer, trash }) => {
    const cases = [
      { local: ["a"], incoming: ["a"] },
      { local: ["a", "b"], incoming: ["b", "a"] },
      { local: ["a"], incoming: ["c", "a", "b"] },
      { local: ["c", "a", "b"], incoming: ["a"] },
      { local: ["a", "b", "c"], incoming: ["d", "c", "a"] },
      { local: ["a", "b"], incoming: ["c", "d"] },
    ];
    for (const names of cases) {
      const library = async (side: Side): Promise<Library> => ({
        items: [gallery(side, names[side], newer === side ? 20 : 10, trash === side || trash === "both" ? 5 : undefined)],
        assets: await pictures(side, names[side]),
      });
      const incoming = await library("incoming");
      await load(await library("local"));
      await merge(incoming);
      const [first, second] = newer === "incoming" ? [names.incoming, names.local] : [names.local, names.incoming];
      expect(await storedNames()).toEqual([...new Set([...first, ...second])]);
      await expectNoDanglingOrOrphanedRows();
      await expectSecondMergeChangesNothing(incoming);
    }
  });

  test("a gallery that already holds the added pictures as another item's files keeps one copy of each", async () => {
    await load({ items: [gallery("local", ["a"], 10), buildImage({ assetId: "local-b" }, { id: "single", now: 1 })], assets: await pictures("local", ["a", "b"]) });
    await merge({ items: [gallery("incoming", ["b", "a"], 20)], assets: await pictures("incoming", ["a", "b"]) });
    expect((await getItem("gallery", "image")).assetIds).toEqual(["local-b", "local-a"]);
    expect(await getDb().assets.count()).toBe(2);
  });

  test("rows saved before content hashes still match, by ID, by files and inside notes", async () => {
    const unhashed = (await pictures("local", ["a", "b", "c"])).map((asset) => ({ ...asset, contentHash: "" }));
    // The oldest rows have no such field at all, so the index does not list them.
    delete (unhashed[0] as Partial<Asset>).contentHash;
    const note = (side: Side, now: number) => buildNote({ content: `![Image](keepall-image:${side}-c)` }, { id: "note", now });
    await load({ items: [gallery("local", ["a"], 10), buildImage({ assetId: "local-b" }, { id: "local-single", now: 1 }), note("local", 10)], assets: unhashed });
    const incoming: Library = {
      items: [gallery("incoming", ["a"], 20), buildImage({ assetId: "incoming-b", caption: "Found" }, { id: "incoming-single", now: 2 }), note("incoming", 5)],
      assets: await pictures("incoming", ["a", "b", "c"]),
    };
    expect(await merge(incoming)).toMatchObject({ added: 0, updated: 2, unchanged: 1 });
    expect((await getItem("gallery", "image")).assetIds).toEqual(["local-a"]);
    expect(await getItem("local-single", "image")).toMatchObject({ caption: "Found", assetIds: ["local-b"] });
    expect(await getDb().assets.count()).toBe(3);
    await expectSecondMergeChangesNothing(incoming);
  });

  test("one picture stored under two IDs ends up under one, in a gallery and in screenshots", async () => {
    const twice = [await picture("a", "local-a"), await picture("a", "local-z")];
    const shot = (assetId: string) => ({ assetId, capturedAt: 1, width: 2, height: 2 });
    await load({
      items: [
        { ...buildImage({ assetId: "x" }, { id: "gallery", now: 10 }), assetIds: ["local-a", "local-z"] },
        { ...buildLink({ url: URL }, { id: "link", now: 10 }), screenshots: [shot("local-z")] },
      ], assets: twice,
    });
    const incoming: Library = {
      items: [buildImage({ assetId: "a" }, { id: "gallery", now: 20 }), { ...buildLink({ url: URL }, { id: "link", now: 20 }), screenshots: [shot("a")] }],
      assets: [await picture("a", "a")],
    };
    await merge(incoming);
    expect((await getItem("gallery", "image")).assetIds).toEqual(["local-a"]);
    expect((await getItem("link", "link")).screenshots).toEqual([shot("local-a")]);
    expect(await getDb().assets.count()).toBe(1);
    await expectSecondMergeChangesNothing(incoming);
  });

  test.each(["local", "incoming"] as const)("a separately saved copy of the same picture keeps the title and collection the newer one lacks (newer: %s)", async (newer) => {
    const collections = [{ id: "reading", name: "Reading", createdAt: 1, pinnedItemIds: [] }];
    const full: Library = { items: [{ ...buildImage({ assetId: "a", title: "Mine" }, { id: "first", now: 10 }), collectionIds: ["reading"] }], assets: [await picture("a", "a")], collections };
    const empty: Library = { items: [buildImage({ assetId: "b" }, { id: "second", now: 20 })], assets: [await picture("a", "b")] };
    await load(newer === "local" ? empty : full);
    const incoming = newer === "local" ? full : empty;
    await merge(incoming);
    const [image] = await getDb().items.toArray();
    expect([image.title, (await getDb().collections.get(image.collectionIds[0]))?.name]).toEqual(["Mine", "Reading"]);
    await expectSecondMergeChangesNothing(incoming);
  });

  test("the source address stays when the newer copy has none", async () => {
    const image = (now: number, sourceUrl: string) => buildImage({ assetId: "a", sourceUrl }, { id: "image", now });
    const assets = [await picture("a", "a")];
    await load({ items: [image(10, URL)], assets });
    await merge({ items: [image(20, "")], assets });
    expect(await getItem("image", "image")).toMatchObject({ sourceUrl: URL, updatedAt: 20 });
    await load({ items: [image(20, "")], assets });
    await merge({ items: [image(10, URL)], assets });
    expect(await getItem("image", "image")).toMatchObject({ sourceUrl: URL });
  });

  test("comparing 200 new images with 200 local ones never reads an original twice", async () => {
    const count = 200;
    const names = (side: Side) => Array.from({ length: count }, (_, index) => `${side}-${index}`);
    const library = async (side: Side): Promise<Library> => ({
      items: names(side).map((name) => buildImage({ assetId: name }, { id: `item-${name}`, now: 1 })),
      assets: await Promise.all(names(side).map((name) => picture(name, name))),
    });
    const incoming = await library("incoming");
    await load(await library("local"));
    // Dexie calls this for every row an assets query returns, whichever method asked.
    let reads = 0;
    const readRow = (asset: Asset) => { reads += 1; return asset; };
    getDb().assets.hook("reading", readRow);
    try {
      expect(await merge(incoming)).toMatchObject({ added: count, updated: 0 });
      expect(reads).toBe(0);

      // Old rows without a hash are read once each to compute it.
      await getDb().assets.bulkPut((await getDb().assets.toArray()).map((asset) => ({ ...asset, contentHash: "" })));
      reads = 0;
      expect(await merge(incoming)).toMatchObject({ added: 0, unchanged: count });
      expect(reads).toBe(2 * count);
    } finally {
      getDb().assets.hook("reading").unsubscribe(readRow);
    }
  });
});

describe("documents and videos", () => {
  const document = (side: Side, updatedAt: number, fields: Partial<DocumentItem> = {}): DocumentItem => ({
    id: "doc", type: "document", format: "markdown", title: "Doc", sourceFileName: "doc.md", assetId: `${side}-file`,
    noteContent: "", tagIds: [], collectionIds: [], createdAt: 1, updatedAt, ...fields,
  });

  test.each(newerSides.flatMap((newer) => trashStates.map((trash) => ({ newer, trash }))))("both versions of an edited file stay, newer: $newer, Trash: $trash", async ({ newer, trash }) => {
    const winner: Side = newer === "incoming" ? "incoming" : "local";
    const library = async (side: Side): Promise<Library> => ({
      items: [document(side, newer === side ? 20 : 10, { noteContent: "Same note", ...trashed(trash === side || trash === "both" ? 5 : undefined) })],
      documents: [await documentFile(`${side} text`, `${side}-file`)],
    });
    const incoming = await library("incoming");
    await load(await library("local"));
    expect((await merge(incoming)).added).toBe(1);
    const original = async (id: string) => new TextDecoder().decode((await getDocumentOriginal(id))?.bytes);
    expect(await original("doc")).toBe(`${winner} text`);
    const [other] = (await getDb().items.toArray()).filter((item) => item.id !== "doc");
    expect(await original(other.id)).toBe(`${winner === "local" ? "incoming" : "local"} text`);
    expect(other).toMatchObject({ title: "Doc", noteContent: "" });
    expect(other.deletedAt).toBe(trash === winner || trash === "both" ? 5 : undefined);
    await expectSecondMergeChangesNothing(incoming);
  });

  test.each([["Trash", 5], ["the library", undefined]])("the older version stays when its only other copy is in %s", async (_place, deletedAt) => {
    await load({
      items: [document("local", 10), document("local", 10, { id: "other", ...trashed(deletedAt) })], documents: [await documentFile("old text", "local-file")],
    });
    const incoming: Library = { items: [document("incoming", 20)], documents: [await documentFile("new text", "incoming-file")] };
    expect(await merge(incoming)).toMatchObject({ added: deletedAt ? 1 : 0, updated: 1 });
    expect(await getDb().documentAssets.count()).toBe(2);
    await expectSecondMergeChangesNothing(incoming);
    if (!deletedAt) return;

    // The version this merge added is the user's to delete: it stays in Trash.
    const [version] = (await getDb().items.toArray()).filter((item) => !["doc", "other"].includes(item.id));
    await deleteItem(version.id);
    const past: Library = { items: [document("incoming", 5)], documents: [await documentFile("old text", "incoming-file")] };
    expect(await merge(past)).toMatchObject({ added: 0 });
    expect((await getDb().items.get(version.id))?.deletedAt).toBeDefined();
  });

  test("a picture never takes the ID of a stored video or document, so the next backup is accepted", async () => {
    const [videoId, documentId] = [crypto.randomUUID(), crypto.randomUUID()];
    await load({
      items: [buildVideo({ assetId: videoId, fileName: "clip.mp4" }, { id: "video", now: 1 }), document("local", 1, { assetId: documentId })],
      videos: [{ id: videoId, mimeType: "video/mp4", byteLength: 4, blob: nodeBlob("clip"), createdAt: 1 }],
      documents: [await documentFile("text", documentId)],
    });
    const incoming: Library = {
      items: [buildImage({ assetId: videoId }, { id: "one", now: 1 }), buildImage({ assetId: documentId }, { id: "two", now: 1 })],
      assets: [await picture("one", videoId), await picture("two", documentId)],
    };
    await merge(incoming);
    const db = getDb();
    const ids = [db.assets, db.videoAssets, db.documentAssets].map((table) => table.toCollection().primaryKeys());
    const stored = (await Promise.all(ids)).flat();
    expect(stored).toHaveLength(4);
    expect(new Set(stored).size).toBe(4);
    await expectSecondMergeChangesNothing(incoming);
  });

  test("a file another document already holds is not kept twice", async () => {
    await load({
      items: [document("local", 10), document("local", 10, { id: "other" })], documents: [await documentFile("old text", "local-file")],
    });
    const incoming: Library = { items: [document("incoming", 20)], documents: [await documentFile("new text", "incoming-file")] };
    expect(await merge(incoming)).toMatchObject({ added: 0, updated: 1 });
    expect(await getDb().items.count()).toBe(2);
    expect(await getDb().documentAssets.count()).toBe(2);
  });

  test.each(newerSides)("tags combine on a video both libraries have (newer: %s)", async (newer) => {
    const tag = (id: string, name: string): Tag => ({ id, name, createdAt: 1 });
    const video = (side: Side): Library => ({
      items: [{ ...buildVideo({ assetId: `${side}-video`, fileName: "clip.mp4" }, { id: "video", now: newer === side ? 20 : 10 }), tagIds: [`${side}-tag`] }],
      videos: [{ id: `${side}-video`, mimeType: "video/mp4", byteLength: 4, blob: nodeBlob("clip"), createdAt: 1 }],
      tags: [tag(`${side}-tag`, side)],
    });
    await load(video("local"));
    expect(await merge(video("incoming"))).toMatchObject({ added: 0, updated: 1 });
    const names = new Map((await getDb().tags.toArray()).map((row) => [row.id, row.name]));
    expect((await getItem("video", "video")).tagIds.map((id) => names.get(id))).toEqual(["local", "incoming"]);
    await expectSecondMergeChangesNothing(video("incoming"));
  });
});

describe("Undo after a merge", () => {
  const pairing = { id: "pairing", relayUrl: "x", agentName: "Agent", pairKey: new Uint8Array(32), createdAt: 1, access: "change" } as const;
  const replaceNote = (id: string) => submitAgentChange(pairing, "request", "add_note", { item_id: id, text: "Agent text", replace: true }) as Promise<{ changeId: string }>;
  const nodeArchive = async () => new NodeBlob([new Uint8Array(await (await exportKeepallArchive()).arrayBuffer())]) as unknown as Blob;
  const png = { id: "upload", bytes: bytesOf("one"), mimeType: "image/png" };
  const addPicture = (id: string) => saveNoteWithImages(id, { content: "Look\n\n![Image](keepall-image:upload)" }, [png]);

  test("the picture of a note an agent replaced is still there after merging a backup made since", async () => {
    const note = await createNote({ content: "Look" });
    const { content } = await addPicture(note.id);
    const { changeId } = await replaceNote(note.id);
    await importKeepallArchiveMerge(await nodeArchive());
    expect(await undoAgentChange(changeId)).toMatchObject({ restored: 1, kept: [] });
    expect((await getItem(note.id, "note")).content).toBe(content);
    expect(await getDb().assets.count()).toBe(1);
    await exportKeepallArchive();
  });

  test("the picture is still there when the merge replaces the last item that shows it", async () => {
    const note = await createNote({ content: "Look" });
    const { content } = await addPicture(note.id);
    const [{ id: pictureId }] = await getDb().assets.toArray();
    // A page's preview with the same bytes is stored once, so the link and the note share it.
    const link = (previewAssetId: string, now: number): LinkItem => ({ ...buildLink({ url: URL }, { id: "link", now }), previewStatus: "ready", previewAssetId });
    await getDb().items.add(link(pictureId, 10));
    const { changeId } = await replaceNote(note.id);
    await merge({ items: [link("new", 20)], assets: [await picture("new preview", "new")] });
    expect(await undoAgentChange(changeId)).toMatchObject({ restored: 1, kept: [] });
    expect((await getItem(note.id, "note")).content).toBe(content);
    expect(await getDb().assets.count()).toBe(2);
    await exportKeepallArchive();
  });

  test("the files of a video and a document an agent changed stay", async () => {
    const id = crypto.randomUUID();
    await load({
      items: [buildVideo({ assetId: id, fileName: "clip.mp4", noteContent: "Mine" }, { id: "video", now: 1 })],
      videos: [{ id, mimeType: "video/mp4", byteLength: 4, blob: nodeBlob("clip"), createdAt: 1 }],
    });
    const doc = await createDocument({ fileName: "a.md", bytes: bytesOf("text"), noteContent: "Mine" });
    const before = await takeLibrary();
    const changes = [await submitAgentChange(pairing, "one", "add_note", { item_id: "video", text: "Agent text", replace: true }), await submitAgentChange(pairing, "two", "move_to_trash", { item_ids: [doc.id] })] as { changeId: string }[];
    await merge(before);
    for (const { changeId } of changes) await undoAgentChange(changeId);
    expect((await getDocumentOriginal(doc.id))?.bytes).toEqual(bytesOf("text"));
    expect(await getDb().videoAssets.count()).toBe(1);
  });
});

test("files in the backup that no item uses are not added", async () => {
  await load({ items: [] });
  await merge({ items: [buildImage({ assetId: "used" }, { id: "image", now: 1 })], assets: [await picture("used", "used"), await picture("spare", "spare")] });
  expect(await getDb().assets.count()).toBe(1);
});

test("canceling after items were joined changes nothing", async () => {
  const asset = { ...await picture("a", "local-a"), contentHash: "" };
  await load({ items: [buildNote({ content: "Mine" }, { id: "note", now: 10 }), buildImage({ assetId: "local-a" }, { id: "image", now: 10 })], assets: [asset] });
  const before = await storedLibrary();
  const controller = new AbortController();
  const put = getDb().items.put.bind(getDb().items);
  let writes = 0;
  vi.spyOn(getDb().items, "put").mockImplementation((item, key) => {
    writes += 1;
    if (writes === 2) controller.abort();
    return put(item, key);
  });
  const incoming: Library = {
    items: [buildNote({ content: "Theirs" }, { id: "note", now: 20 }), { ...buildImage({ assetId: "a" }, { id: "image", now: 20 }), assetIds: ["a", "b"] }],
    assets: [await picture("a", "a"), await picture("b", "b")],
  };
  await expect(merge(incoming, controller.signal)).rejects.toMatchObject({ name: "AbortError" });
  expect(writes).toBe(2);
  expect(await storedLibrary()).toEqual(before);
});

test("two libraries that merge each other's ZIP backup end with the same content", async () => {
  const readable = async (blob: Blob) => new NodeBlob([new Uint8Array(await blob.arrayBuffer())]) as unknown as Blob;
  const png = (name: string) => ({ bytes: bytesOf(name), mimeType: "image/png" });
  const link = await createLink({ url: URL, noteContent: "Shared" });
  const image = await createImage({ assets: [png("one"), png("two")], caption: "Shared caption" });
  const doc = await createDocument({ fileName: "notes.md", bytes: bytesOf("Shared file") });
  await createNote({ content: "Shared note" });
  const start = await readable(await exportKeepallArchive());

  await updateLink(link.id, { url: URL, noteContent: "Laptop thoughts" });
  await updateDocument(doc.id, { title: "Notes", noteContent: "Laptop", content: "Laptop file" });
  await createNote({ content: "Laptop note" });
  const laptop = await readable(await exportKeepallArchive());

  await clear();
  await importKeepallArchiveMerge(start);
  await updateLink(link.id, { url: URL, noteContent: "Desktop thoughts" });
  await setLinkPreviewPending(link.id);
  await deleteItem(image.id);
  await createNote({ content: "Desktop note" });
  const desktop = await readable(await exportKeepallArchive());

  const content = async () => (await describeItems()).sort();
  await importKeepallArchiveMerge(laptop);
  const onDesktop = await content();
  await expectNoDanglingOrOrphanedRows();
  await clear();
  await importKeepallArchiveMerge(laptop);
  await importKeepallArchiveMerge(desktop);
  expect(await content()).toEqual(onDesktop);
  // Only the laptop changed the document, so its older file is not kept as another item.
  expect(onDesktop).toEqual([
    "document notes.md: Laptop (Laptop file)", "image in Trash: Shared caption",
    `link: Desktop thoughts${JOIN}Laptop thoughts`, "note: Desktop note", "note: Laptop note", "note: Shared note",
  ].sort());
});

/** One line per stored item, without the IDs and dates that differ between libraries. */
async function describeItems() {
  return Promise.all((await getDb().items.toArray()).map(async (item) => {
    const place = item.deletedAt === undefined ? "" : " in Trash";
    if (item.type === "note") return `note${place}: ${item.content}`;
    if (item.type === "link") return `link${place}: ${item.noteContent ?? ""}`;
    if (item.type === "image") return `image${place}: ${item.caption}`;
    if (item.type === "video") return `video${place}: ${item.noteContent}`;
    return `document${place} ${item.sourceFileName}: ${item.noteContent} (${new TextDecoder().decode((await getDocumentOriginal(item.id))?.bytes)})`;
  }));
}
