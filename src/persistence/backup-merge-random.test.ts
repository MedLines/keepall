import { Blob as NodeBlob, File as NodeFile } from "node:buffer";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createDevice, type Device } from "../../test-support/devices";
import { expectNoDanglingOrOrphanedRows } from "../../test-support/library-integrity";
import type { Item } from "@/domain/item";
import { noteImageAssetIds } from "@/domain/note";
import { writtenTextOf, type WithTextHistory } from "@/domain/text-history";
import { getDb } from "./db";
import { createDocument, getDocumentOriginal, updateDocument } from "./documents";
import { assignTagToItem, createImage, createLink, createNote, saveNoteWithImages, updateImage, updateLink, updateNote } from "./items";
import { createTag } from "./tags";
import { createVideo, updateVideoDetails } from "./videos";

/**
 * Random edits, deletions and merges on three devices, checked against a model that knows what really happened. The
 * model never looks at a list of earlier texts: it remembers which texts each device has seen, and which it shows.
 *
 * `MERGE_SEEDS=1-2000 pnpm vitest run src/persistence/backup-merge-random.test.ts` runs more than the usual few.
 */
const [firstSeed, lastSeed] = (process.env.MERGE_SEEDS ?? "1-6").split("-").map(Number);
const JOIN = "\n\n---\n\n";
const bytes = (text: string) => new TextEncoder().encode(text);

/** mulberry32 */
function randomFrom(seed: number) {
  let state = seed;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  return { below: (count: number) => Math.floor(next() * count), chance: (share: number) => next() < share };
}

const LINK = "https://example.com/";
const NAMES = ["note", "link", "image", "video", "document", "separate-links", "separate-images", "pictures"] as const;
type Name = (typeof NAMES)[number];
const picture = (name: string) => ({ bytes: bytes(name), mimeType: "image/png" });

const create = {
  note: (content: string) => createNote({ content }),
  link: (noteContent: string) => createLink({ url: `${LINK}one`, noteContent }),
  image: (caption: string) => createImage({ assets: [picture("one")], caption }),
  video: (content: string) => createVideo(new File([bytes("clip")], "clip.mp4", { type: "video/mp4" }), null, "Clip", { content, format: "plain" }),
  document: (noteContent: string) => createDocument({ fileName: "a.md", bytes: bytes("f0x"), noteContent }),
  "separate-links": (noteContent: string) => createLink({ url: `${LINK}two`, noteContent }),
  "separate-images": (caption: string) => createImage({ assets: [picture("two")], caption }),
  pictures: (content: string) => createNote({ content }),
} satisfies Record<Name, (text: string) => Promise<Item>>;

/** The device's own item of each kind; the ones saved separately have another ID on each device. */
async function find(name: Name, ids: ReadonlyMap<Name, string>): Promise<WithTextHistory<Item>> {
  const items = await getDb().items.toArray();
  const found = items.filter((item) => name === "separate-links" ? item.type === "link" && item.url === `${LINK}two`
    : name === "separate-images" ? item.type === "image" && item.title !== "Spare" && item.id !== ids.get("image") : item.id === ids.get(name));
  expect(found, name).toHaveLength(1);
  return found[0];
}

async function write(item: Item, text: string, attach?: string): Promise<Item> {
  if (item.type === "note" && attach) return saveNoteWithImages(item.id, { content: text }, [{ id: "upload", ...picture(attach) }]);
  if (item.type === "note") return updateNote(item.id, { content: text });
  if (item.type === "link") return updateLink(item.id, { url: item.url, noteContent: text });
  if (item.type === "image") return updateImage(item.id, { caption: text });
  if (item.type === "video") return updateVideoDetails(item.id, { title: "Clip", noteContent: text, noteFormat: "plain" });
  return updateDocument(item.id, { title: "a", noteContent: text });
}

/** What one device shows and has ever seen, of one text. */
type Known = { live: Set<string>; seen: Set<string> };
const known = (...live: string[]): Known => ({ live: new Set(live), seen: new Set(live) });

/** A text stays unless the other side saw it and no longer shows it. */
function mergeKnown(here: Known, there: Known, thereIsNewer: boolean): Known {
  const live = [...here.live, ...there.live].filter((text) =>
    (here.live.has(text) || !here.seen.has(text)) && (there.live.has(text) || !there.seen.has(text)));
  // Each side removed all the other shows: something has to stay, and it is the newer side's.
  const kept = live.length || !here.live.size || !there.live.size ? live : [...(thereIsNewer ? there : here).live];
  return { live: new Set(kept), seen: new Set([...here.seen, ...there.seen]) };
}

type Library = { device: Device; skew: number; texts: Map<Name, Known>; file: Known; exact: boolean };

async function run(seed: number) {
  const random = randomFrom(seed);
  // One run in three passes through the released version, which drops the lists: then nothing may be lost, but an
  // old text may join again.
  const passesReleasedVersion = seed % 3 === 0;
  let clock = Date.UTC(2026, 0, 1);
  let count = 0;
  const token = () => `t${count += 1}x`;
  const attached = new Map<string, string>();
  const libraries: Library[] = Array.from({ length: 3 }, () => ({
    device: createDevice(), skew: random.chance(0.5) ? 0 : (random.below(21) - 10) * 86_400_000, texts: new Map(), file: known("f0x"), exact: true,
  }));
  const ids = new Map<Name, string>();
  const at = (library: Library) => vi.setSystemTime((clock += 1 + random.below(60_000)) + library.skew);

  const [first, ...others] = libraries;
  for (const name of NAMES) {
    const text = token();
    at(first);
    ids.set(name, (await first.device.on((): Promise<Item> => create[name](text))).id);
    first.texts.set(name, known(text));
  }
  for (const library of others) {
    for (const name of ["separate-links", "separate-images"] as const) {
      const text = token();
      at(library);
      await library.device.on((): Promise<Item> => create[name](text));
      library.texts.set(name, known(text));
    }
    if (random.chance(0.5)) await library.device.on(() => createImage({ assets: [picture("p1")], title: "Spare" }));
  }
  const check = async (library: Library, label: string) => library.device.on(async () => {
    await expectNoDanglingOrOrphanedRows();
    const items = await getDb().items.toArray();
    for (const [name, { live, seen }] of library.texts) {
      const text = writtenTextOf(await find(name, ids));
      const shown = text.match(/t\d+x/g) ?? [];
      const where = `seed ${seed}, ${label}, ${name}: ${text}`;
      expect(shown.length, where).toBe(new Set(shown).size);
      if (library.exact && name !== "pictures") expect(shown.toSorted(), where).toEqual([...live].toSorted());
      for (const wanted of live) expect(shown, where).toContain(wanted);
      for (const one of shown) expect(seen.has(one), where).toBe(true);
      if (name !== "pictures") continue;
      for (const version of text.split(JOIN)) {
        const [tokenHere] = version.match(/t\d+x/) ?? [];
        const wanted = tokenHere && attached.get(tokenHere);
        const [assetId] = noteImageAssetIds(version);
        const asset = assetId ? await getDb().assets.get(assetId) : undefined;
        expect(asset && new TextDecoder().decode(asset.bytes), where).toBe(wanted);
      }
    }
    const documents = items.filter((item) => item.type === "document");
    const files = await Promise.all(documents.map(async ({ id }) => new TextDecoder().decode((await getDocumentOriginal(id))?.bytes)));
    for (const wanted of library.file.live) expect(files, `seed ${seed}, ${label}`).toContain(wanted);
    // Without the lists, a file can stay both as the document and as its older version.
    if (library.exact) expect(files.length, `seed ${seed}, ${label}: ${files}`).toBe(new Set(files).size);
    if (library.exact && library.file.live.size === 1 && !diverged) expect(files, `seed ${seed}, ${label}`).toEqual([...library.file.live]);
  });

  let diverged = false;
  const merge = async (here: Library, there: Library, label: string) => {
    const dates = async (library: Library) => new Map(await library.device.on(async () => {
      const all: [Name, number][] = [];
      for (const name of library.texts.keys()) all.push([name, (await find(name, ids)).updatedAt]);
      return all;
    }));
    const [mine, theirs] = [await dates(here), await dates(there)];
    const file = await there.device.backup();
    await here.device.mergeFile(file);
    for (const [name, other] of there.texts) {
      const own = here.texts.get(name);
      here.texts.set(name, own ? mergeKnown(own, other, theirs.get(name)! > mine.get(name)!) : { live: new Set(other.live), seen: new Set(other.seen) });
    }
    if (here.texts.has("document") && there.texts.has("document")) {
      const next = mergeKnown(here.file, there.file, theirs.get("document")! > mine.get("document")!);
      if (next.live.size > 1) diverged = true;
      here.file = next;
    }
    here.exact &&= there.exact;
    await check(here, label);
    const before = await here.device.on(() => getDb().items.toArray());
    expect(await here.device.mergeFile(file), `seed ${seed}, ${label}, again`).toMatchObject({ added: 0, updated: 0 });
    expect(await here.device.on(() => getDb().items.toArray()), `seed ${seed}, ${label}, again`).toEqual(before);
  };

  for (const library of others) await merge(library, first, "start");

  for (let step = 0; step < 14; step += 1) {
    const library = libraries[random.below(3)];
    if (random.chance(0.45)) {
      const other = libraries.filter((candidate) => candidate !== library)[random.below(2)];
      await merge(library, other, `step ${step}`);
      if (random.chance(0.5)) await merge(other, library, `step ${step} back`);
      continue;
    }
    at(library);
    if (passesReleasedVersion && random.chance(0.2)) {
      library.exact = false;
      await library.device.on(async () => {
        const rows = (await getDb().items.toArray() as WithTextHistory<Item>[]).map((item) => {
          const row = { ...item, earlierTexts: item.earlierTexts?.slice(0, random.below(3)) };
          if (item.type !== "video") delete row.earlierTexts;
          return row;
        });
        await getDb().items.clear();
        await getDb().items.bulkAdd(rows);
      });
      continue;
    }
    const name = NAMES[random.below(NAMES.length)];
    const text = library.texts.get(name)!;
    if (name === "document" && random.chance(0.5)) {
      const next = `f${count += 1}x`;
      await library.device.on(async () => {
        const item = await find(name, ids);
        const old = new TextDecoder().decode((await getDocumentOriginal(item.id))!.bytes);
        await updateDocument(item.id, { title: "a", noteContent: writtenTextOf(item), content: next });
        library.file.live.delete(old);
      });
      library.file.live.add(next);
      library.file.seen.add(next);
      continue;
    }
    await library.device.on(async () => {
      const item = await find(name, ids);
      if (random.chance(0.2)) {
        const tag = await createTag({ name: `Tag ${random.below(3)}` });
        await assignTagToItem(item.id, tag.id);
        return;
      }
      const versions = writtenTextOf(item) ? writtenTextOf(item).split(JOIN) : [];
      const index = random.below(Math.max(1, versions.length));
      const removes = random.chance(0.25);
      const isNote = item.type === "note";
      if (removes && versions.length <= 1 && isNote) return;
      const adds = !removes && random.chance(0.25);
      const added = token();
      const attach = name === "pictures" && !removes && random.chance(0.6) ? `p${random.below(3)}` : undefined;
      if (attach) attached.set(added, attach);
      const body = attach ? `${added}\n\n![Image](keepall-image:upload)` : added;
      const gone = adds ? undefined : versions[index]?.match(/t\d+x/)?.[0];
      const next = removes ? versions.toSpliced(index, 1) : versions.toSpliced(index, adds ? 0 : 1, body);
      await write(item, next.join(JOIN), attach);
      if (gone) text.live.delete(gone);
      if (!removes) { text.live.add(added); text.seen.add(added); }
    });
  }
  for (let turn = 0; turn < 4; turn += 1) await merge(libraries[turn % 3], libraries[(turn + 1) % 3], `end ${turn}`);
}

beforeEach(() => {
  vi.stubGlobal("Blob", NodeBlob);
  vi.stubGlobal("File", NodeFile);
  vi.useFakeTimers({ toFake: ["Date"] });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test(`random edits and merges keep every current text and bring none back (seeds ${firstSeed} to ${lastSeed})`, { timeout: 3_600_000 }, async () => {
  for (let seed = firstSeed; seed <= lastSeed; seed += 1) await run(seed);
});
