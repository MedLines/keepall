import { Blob as NodeBlob, File as NodeFile } from "node:buffer";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createDevice, type Device } from "../../test-support/devices";
import { expectNoDanglingOrOrphanedRows } from "../../test-support/library-integrity";
import type { Item } from "@/domain/item";
import { TEXT_HISTORY_LIMIT, writtenTextOf, type WithTextHistory } from "@/domain/text-history";
import { submitAgentChange, undoAgentChange } from "./agent-changes";
import { importKeepallArchiveReplace } from "./backup-archive";
import { getDb } from "./db";
import { createDocument, getDocumentOriginal, updateDocument } from "./documents";
import { assignTagToItem, createImage, createLink, createNote, deleteItem, saveNoteWithImages, updateImage, updateLink, updateNote } from "./items";
import { createTag } from "./tags";
import { createVideo, updateVideoDetails } from "./videos";

const JOIN = "\n\n---\n\n";
const pairing = { id: "pairing", relayUrl: "x", agentName: "Agent", pairKey: new Uint8Array(32), createdAt: 1, access: "change" } as const;
const bytes = (text: string) => new TextEncoder().encode(text);

const BASE = [
  "Weekend plan", "", "- [ ] Buy milk", "- [ ] Call Sam", "", "We meet at teh station.", "", "Bring a coat, and a warm ha",
].join("\n");

/** What people do to a note all day. */
const EDITS: [string, (text: string) => string][] = [
  ["add a line at the start", (text) => `Read this first\n${text}`],
  ["add a line at the end", (text) => `${text}\nThat is all`],
  ["continue the last sentence", (text) => `${text} and gloves`],
  ["make the first line a heading", (text) => `# ${text}`],
  ["fix a typo", (text) => text.replace("teh", "the")],
  ["tick a task", (text) => text.replace("[ ] Buy", "[x] Buy")],
  ["add a list item in the middle", (text) => text.replace("- [ ] Call", "- [ ] Feed the cat\n- [ ] Call")],
  ["delete a middle line", (text) => text.replace("- [ ] Call Sam\n", "")],
  ["make a word bold", (text) => text.replace("station", "**station**")],
  ["finish the last word", (text) => `${text}t`],
  ["delete the last paragraph", (text) => text.slice(0, text.lastIndexOf("\n\n"))],
];

type Kind = { name: string; create: (text: string) => Promise<{ id: string }>; write: (id: string, text: string) => Promise<unknown> };
const KINDS: Kind[] = [
  { name: "a note", create: (content) => createNote({ content }), write: (id, content) => updateNote(id, { content }) },
  {
    name: "the note on a link", create: (noteContent) => createLink({ url: "https://example.com/", noteContent }),
    write: (id, noteContent) => updateLink(id, { url: "https://example.com/", noteContent }),
  },
  {
    name: "an image's caption", create: (caption) => createImage({ assets: [{ bytes: bytes("picture"), mimeType: "image/png" }], caption }),
    write: (id, caption) => updateImage(id, { caption }),
  },
  {
    name: "the note on a video",
    create: (content) => createVideo(new File([bytes("clip")], "clip.mp4", { type: "video/mp4" }), null, "Clip", { content, format: "plain" }),
    write: (id, noteContent) => updateVideoDetails(id, { title: "Clip", noteContent, noteFormat: "plain" }),
  },
  {
    name: "the note on a document", create: (noteContent) => createDocument({ fileName: "a.md", bytes: bytes("file"), noteContent }),
    write: (id, noteContent) => updateDocument(id, { title: "a", noteContent }),
  },
];

let now = Date.UTC(2026, 0, 1);
const later = (by = 60_000) => vi.setSystemTime(now += by);

beforeEach(() => {
  vi.stubGlobal("Blob", NodeBlob);
  vi.stubGlobal("File", NodeFile);
  vi.useFakeTimers({ toFake: ["Date"] });
  later();
});
afterEach(async () => {
  await expectNoDanglingOrOrphanedRows();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const storedItems = async () => await getDb().items.toArray() as WithTextHistory<Item>[];
const textsOn = (device: Device) => device.on(async () => (await storedItems()).map(writtenTextOf));
const versionsOn = async (device: Device) => (await textsOn(device)).map((text) => text.split(JOIN));

/** Two devices with the same item: one made it and the other merged its backup. */
async function pair(kind: Kind, text = BASE) {
  const [one, two] = [createDevice(), createDevice()];
  const { id } = await one.on(() => kind.create(text));
  await two.merge(one);
  later();
  const edit = (device: Device, change: (text: string) => string) => device.on(async () => {
    later();
    const item = (await getDb().items.get(id))!;
    await kind.write(id, change(writtenTextOf(item)));
  });
  return { one, two, id, edit };
}

/** Both devices merge each other's backup until nothing is left to exchange. */
async function sync(one: Device, two: Device) {
  await two.merge(one);
  await one.merge(two);
  for (const [to, from] of [[two, one], [one, two]]) expect(await to.merge(from)).toMatchObject({ added: 0, updated: 0 });
}

describe.each(KINDS)("$name", (kind) => {
  test.each(EDITS)("an edit on one device wins as it is: %s", async (_name, change) => {
    const { one, two, edit } = await pair(kind);
    await edit(one, change);
    const edited = change(BASE);
    expect(edited).not.toBe(BASE);
    // The device that was edited reads the older copy first, then the other one reads the edit.
    expect(await one.merge(two)).toMatchObject({ added: 0, updated: 0, unchanged: 1 });
    expect(await textsOn(one)).toEqual([edited]);
    expect(await two.merge(one)).toMatchObject({ added: 0, updated: 1 });
    expect(await textsOn(two)).toEqual([edited]);
  });

  test("texts edited on both devices join once, and a cleaned-up note stays clean", async () => {
    const { one, two, edit } = await pair(kind);
    await edit(one, (text) => text.replace("milk", "bread"));
    await edit(two, (text) => text.replace("Sam", "Alex"));
    await sync(one, two);
    const joined = [BASE.replace("Sam", "Alex"), BASE.replace("milk", "bread")];
    expect(await versionsOn(one)).toEqual([joined]);
    expect(await versionsOn(two)).toEqual([joined]);

    const clean = BASE.replace("Sam", "Alex").replace("milk", "bread");
    await edit(two, () => clean);
    await sync(one, two);
    expect([await textsOn(one), await textsOn(two)]).toEqual([[clean], [clean]]);
  });

  test("a clock that runs ahead can't bring an old text back", async () => {
    const { one, two, id, edit } = await pair(kind);
    await two.on(async () => {
      vi.setSystemTime(now + 86_400_000);
      await assignTagToItem(id, (await createTag({ name: "Later" })).id);
      vi.setSystemTime(now);
    });
    await edit(one, (text) => text.replace("milk", "bread"));
    await sync(one, two);
    for (const device of [one, two]) {
      expect(await textsOn(device)).toEqual([BASE.replace("milk", "bread")]);
      expect(await device.on(async () => (await storedItems())[0].tagIds.length)).toBe(1);
    }
  });

  test("when a text went back to an earlier one, the later date decides", async () => {
    const { one, two, edit } = await pair(kind);
    await edit(one, () => "Second");
    await two.merge(one);
    await edit(one, () => BASE);
    await sync(one, two);
    expect([await textsOn(one), await textsOn(two)]).toEqual([[BASE], [BASE]]);
  });

  test("an item from before the lists: the untouched copy gives way, a changed one joins once", async () => {
    const forget = (device: Device) => device.on(async () => {
      const rows = (await storedItems()).map((item) => { const row = { ...item }; delete row.earlierTexts; return row; });
      await getDb().items.clear();
      await getDb().items.bulkAdd(rows);
    });
    const { one, two, edit } = await pair(kind);
    await edit(one, (text) => text.replace("milk", "bread"));
    await forget(one);
    await sync(one, two);
    expect([await textsOn(one), await textsOn(two)]).toEqual([[BASE.replace("milk", "bread")], [BASE.replace("milk", "bread")]]);

    await edit(one, (text) => text.replace("bread", "tea"));
    await forget(one);
    await forget(two);
    await sync(one, two);
    expect(await versionsOn(two)).toEqual([[BASE.replace("milk", "tea"), BASE.replace("milk", "bread")]]);
    await edit(one, () => "Clean");
    await sync(one, two);
    expect([await textsOn(one), await textsOn(two)]).toEqual([["Clean"], ["Clean"]]);
  });

  test("a trip through the released version, which drops or keeps an old list, loses no text", async () => {
    for (const keep of [0, 1]) {
      const { one, two, edit } = await pair(kind);
      for (const text of ["One", "Two", "Three"]) await edit(one, () => text);
      await edit(two, () => "Other");
      // The released version stores the row without the list, or, for videos, with the list as it was.
      await one.on(async () => {
        const rows = (await storedItems()).map((item) => ({ ...item, earlierTexts: item.earlierTexts?.slice(0, keep) }));
        await getDb().items.clear();
        await getDb().items.bulkAdd(rows);
      });
      await sync(one, two);
      for (const device of [one, two]) expect((await versionsOn(device)).flat().sort()).toEqual(["Other", "Three"]);
    }
  });

  test("a part that was deleted and put back stays, against your own backup and across two devices", async () => {
    const { one, two, edit } = await pair(kind, `Ideas${JOIN}Buy milk`);
    await edit(one, () => "Ideas");
    const old = await one.backup();
    await sync(one, two);
    await edit(one, () => `Ideas${JOIN}Buy milk`);
    await one.mergeFile(old);
    expect(await versionsOn(one)).toEqual([["Ideas", "Buy milk"]]);
    await sync(one, two);
    expect([await versionsOn(one), await versionsOn(two)]).toEqual([[["Ideas", "Buy milk"]], [["Ideas", "Buy milk"]]]);

    // Another edit doesn't change that, and neither does deleting it again for good.
    await edit(two, () => `Ideas, better${JOIN}Buy milk`);
    await two.mergeFile(old);
    expect(await versionsOn(two)).toEqual([["Ideas, better", "Buy milk"]]);
    await edit(two, () => "Ideas, better");
    await sync(one, two);
    expect([await textsOn(one), await textsOn(two)]).toEqual([["Ideas, better"], ["Ideas, better"]]);
  });

  test("a part kept after all when cleaning up a joined text stays", async () => {
    const { one, two, edit } = await pair(kind, "Start");
    await edit(one, () => "One");
    await edit(two, () => "Two");
    await sync(one, two);
    await edit(one, () => "One");
    await sync(one, two);
    await edit(one, () => `One${JOIN}Two`);
    await sync(one, two);
    expect([await versionsOn(one), await versionsOn(two)]).toEqual([[["One", "Two"]], [["One", "Two"]]]);
  });

  test("ticking and unticking leaves one clean text, whoever does it and however often devices sync", async () => {
    const { one, two, edit } = await pair(kind, "- [ ] Milk");
    const [open, done] = ["- [ ] Milk", "- [x] Milk"];
    const backups: Blob[] = [];
    for (let turn = 0; turn < 8; turn += 1) {
      backups.push(await one.backup());
      const text = turn % 2 ? open : done;
      await edit(turn % 3 ? one : two, () => text);
      await sync(one, two);
      expect([await textsOn(one), await textsOn(two)]).toEqual([[text], [text]]);
    }
    // Several turns on one device before the next sync, and every old backup.
    for (const text of [done, open, done]) await edit(one, () => text);
    for (const file of backups) await one.mergeFile(file);
    await sync(one, two);
    expect([await textsOn(one), await textsOn(two)]).toEqual([[done], [done]]);
  });

  test("a part one device put back survives another device that put it back and deleted it again", async () => {
    const { one, two, edit } = await pair(kind, `Ideas${JOIN}Buy milk`);
    await edit(one, () => "Ideas");
    await sync(one, two);
    await edit(two, () => `Ideas${JOIN}Buy milk`);
    for (const text of [`Ideas${JOIN}Buy milk`, "Ideas"]) await edit(one, () => text);
    await sync(one, two);
    expect([await versionsOn(one), await versionsOn(two)]).toEqual([[["Ideas", "Buy milk"]], [["Ideas", "Buy milk"]]]);
  });

  test("a text put back in the released version isn't lost", async () => {
    // It keeps no lists on most items, and on videos the list as it was.
    const released = kind.name === "the note on a video" ? (item: WithTextHistory<Item>) => item.earlierTexts : () => undefined;
    const { one, two, id, edit } = await pair(kind, "First");
    await edit(one, () => "Second");
    await sync(one, two);
    await two.on(async () => {
      later();
      await kind.write(id, "First");
      const rows = (await storedItems()).map((item) => ({ ...item, earlierTexts: released(item) }));
      await getDb().items.clear();
      await getDb().items.bulkAdd(rows);
    });
    await sync(one, two);
    for (const device of [one, two]) expect((await versionsOn(device)).flat()).toContain("First");
  });

  test("an agent's change that was undone isn't merged back from a backup", async () => {
    const { one, two, id } = await pair(kind, `Ideas${JOIN}Buy milk`);
    const changeId = await one.on(async () => {
      later();
      return (await submitAgentChange(pairing, "one", "add_note", { item_id: id, text: "Ideas", replace: true }) as { changeId: string }).changeId;
    });
    const old = await one.backup();
    await two.merge(one);
    await one.on(async () => { later(); await undoAgentChange(changeId); });
    await one.mergeFile(old);
    await sync(one, two);
    expect([await versionsOn(one), await versionsOn(two)]).toEqual([[["Ideas", "Buy milk"]], [["Ideas", "Buy milk"]]]);
  });
});

const dropLists = (device: Device) => device.on(async () => {
  const rows = (await storedItems()).map((item) => ({ ...item, earlierTexts: undefined }));
  await getDb().items.clear();
  await getDb().items.bulkAdd(rows);
});

describe.each(KINDS.slice(0, 2))("$name, last saved by the released version", (kind) => {
  const [SHORT, LONG] = ["Plan", `Plan${JOIN}Bring the tent`];
  /** The released version stores rows without a list. */
  const inReleased = async (device: Device, change: () => Promise<void> = async () => {}) => {
    await change();
    await dropLists(device);
  };
  const tag = (device: Device, id: string) => device.on(async () => { later(); await assignTagToItem(id, (await createTag({ name: "Trip" })).id); });

  test.each(["the one that typed it", "the other one"])("a part deleted there and typed again here stays; newer: %s", async (newer) => {
    const { one: phone, two: laptop, edit } = await pair(kind, LONG);
    await inReleased(phone, () => edit(phone, () => SHORT));
    // Another edit first: the row then has a list, which still can't know what was deleted before.
    const steps = [
      async () => { await edit(phone, () => "Plan B"); await edit(phone, () => `Plan B${JOIN}Bring the tent`); },
      () => edit(laptop, () => SHORT),
    ];
    for (const step of newer === "the other one" ? steps : steps.reverse()) await step();
    await sync(phone, laptop);
    for (const device of [phone, laptop]) expect((await versionsOn(device)).flat()).toContain("Bring the tent");
  });

  test.each(["the one that typed it", "the other one"])("a part deleted there and typed again as the first edit here stays; newer: %s", async (newer) => {
    const { one: phone, two: laptop, edit } = await pair(kind, LONG);
    await inReleased(phone, () => edit(phone, () => SHORT));
    const steps = [() => edit(phone, () => LONG), () => edit(laptop, () => SHORT)];
    for (const step of newer === "the other one" ? steps : steps.reverse()) await step();
    await sync(phone, laptop);
    expect([await textsOn(phone), await textsOn(laptop)]).toEqual([[LONG], [LONG]]);
    // It can still be deleted for good.
    await edit(laptop, () => SHORT);
    await sync(phone, laptop);
    expect([await textsOn(phone), await textsOn(laptop)]).toEqual([[SHORT], [SHORT]]);
  });

  test("a part put back there stays when the item is only tagged here", async () => {
    const { one: phone, two: laptop, id, edit } = await pair(kind, LONG);
    await edit(laptop, () => SHORT);
    await sync(phone, laptop);
    await inReleased(phone, () => edit(phone, () => LONG));
    await tag(phone, id);
    await tag(phone, id);
    await sync(phone, laptop);
    expect([await textsOn(phone), await textsOn(laptop)]).toEqual([[LONG], [LONG]]);
  });

  test("edits after both devices updated leave one clean text from the first merge on", async () => {
    const { one, two, edit } = await pair(kind, "Edit 0");
    await inReleased(one, () => edit(one, () => "Edit 1"));
    await two.merge(one);
    await inReleased(two);
    for (const [round, device] of [two, two, one, two, one, one].entries()) {
      await edit(device, () => `Later ${round}`);
      await sync(one, two);
      expect([await textsOn(one), await textsOn(two)]).toEqual([[`Later ${round}`], [`Later ${round}`]]);
    }
  });

  test("edits here leave one clean text while the other device stays on that version", async () => {
    const { one, two, edit } = await pair(kind, "Edit 0");
    await inReleased(one, () => edit(one, () => "Edit 1"));
    await two.merge(one);
    await inReleased(two);
    for (let round = 2; round <= 8; round += 1) {
      await edit(one, () => `Edit ${round}`);
      await one.merge(two);
      expect(await textsOn(one)).toEqual([`Edit ${round}`]);
      await two.merge(one);
      await inReleased(two);
      expect(await textsOn(two)).toEqual([`Edit ${round}`]);
    }
    // It updates. Its first edit replaces a text whose list it had dropped, so that merge keeps both. Never again.
    await edit(two, () => "Updated");
    await sync(one, two);
    expect(await versionsOn(one)).toEqual([["Updated", "Edit 8"]]);
    for (const [round, device] of [two, one, two].entries()) {
      await edit(device, () => `Later ${round}`);
      await sync(one, two);
      expect([await textsOn(one), await textsOn(two)]).toEqual([[`Later ${round}`], [`Later ${round}`]]);
    }
  });
});

test("a cleared note stays cleared, and a note added since stays", async () => {
  const link = KINDS[1];
  const cleared = await pair(link);
  await cleared.edit(cleared.one, () => "");
  await sync(cleared.one, cleared.two);
  expect([await textsOn(cleared.one), await textsOn(cleared.two)]).toEqual([[""], [""]]);

  const added = await pair(link, "");
  await added.edit(added.one, () => "Why I kept this");
  await added.two.on(async () => { later(); await updateLink(added.id, { url: "https://example.com/", title: "A title" }); });
  await sync(added.one, added.two);
  expect(await textsOn(added.two)).toEqual(["Why I kept this"]);
});

test("edits on each device between merges leave one version per device at most", async () => {
  const [note] = KINDS;
  const { one, two, edit } = await pair(note, "Zero");
  const three = createDevice();
  await three.merge(one);
  const devices = [one, two, three];
  // Each person edits their own part of the note.
  const editOwn = (index: number, line: string) => (text: string) => {
    const versions = text.split(JOIN);
    const own = Math.max(0, versions.findIndex((version) => version.endsWith(`device ${index}`)));
    return versions.toSpliced(own, 1, line).join(JOIN);
  };
  for (let round = 0; round < 5; round += 1) {
    for (const [index, device] of devices.entries()) await edit(device, editOwn(index, `Round ${round}, device ${index}`));
    for (const [index, device] of devices.entries()) await device.merge(devices[(index + 1) % 3]);
    for (const device of devices) expect((await versionsOn(device))[0].length).toBeLessThanOrEqual(3);
  }
  for (let turn = 0; turn < 6; turn += 1) await devices[turn % 3].merge(devices[(turn + 1) % 3]);
  const settled = await versionsOn(one);
  expect(settled[0].toSorted()).toEqual([0, 1, 2].map((index) => `Round 4, device ${index}`));
  for (const device of devices) expect((await versionsOn(device))[0].toSorted()).toEqual(settled[0].toSorted());
});

test("a part edited on one device and another part edited on the other don't bring the old parts back", async () => {
  const { one, two, edit } = await pair(KINDS[0], `First${JOIN}Second`);
  await edit(one, (text) => text.replace("First", "First, better"));
  await edit(two, (text) => text.replace("Second", "Other"));
  await sync(one, two);
  for (const device of [one, two]) expect((await versionsOn(device))[0].toSorted()).toEqual(["First, better", "Other"]);
});

test.each([
  ["", (rows: WithTextHistory<Item>[]) => rows],
  [", also after a trip through the released version", (rows: WithTextHistory<Item>[]) => rows.map((item) => ({ ...item, earlierTexts: undefined }))],
])("a text a merge added to an item nobody edited isn't dropped by the next merge%s", async (_name, trip) => {
  const link = (noteContent: string) => createLink({ url: "https://example.com/", noteContent });
  const [one, two, three] = [createDevice(), createDevice(), createDevice()];
  await two.on(() => link("Theirs"));
  later();
  const { id } = await one.on(() => link("Mine"));
  await three.merge(one);
  // Both saved the same link, so the note on the first device now holds both texts.
  await one.merge(two);
  expect(await versionsOn(one)).toEqual([["Mine", "Theirs"]]);
  await one.on(async () => {
    const rows = trip(await storedItems());
    await getDb().items.clear();
    await getDb().items.bulkAdd(rows);
  });
  later();
  await three.on(() => updateLink(id, { url: "https://example.com/", noteContent: "Mine, better" }));
  await three.merge(one);
  await one.merge(three);
  for (const device of [one, three]) expect((await versionsOn(device)).flat()).toEqual(expect.arrayContaining(["Mine, better", "Theirs"]));
});

test("your own backup, merged later, changes no note that was only edited since", async () => {
  const device = createDevice();
  const ids = await device.on(async () => {
    const made: string[] = [];
    for (const kind of KINDS) for (const text of ["", " again"]) {
      if (kind.name === "an image's caption" && text || kind.name === "the note on a link" && text) continue;
      made.push((await kind.create(`${kind.name}${text}: ${BASE}`)).id);
    }
    return made;
  });
  later();
  const backup = await device.backup();
  await device.on(async () => {
    for (const id of ids) {
      const item = (await getDb().items.get(id))!;
      const kind = KINDS.find(({ name }) => writtenTextOf(item).startsWith(name))!;
      for (const [, change] of EDITS) { later(); await kind.write(id, change(writtenTextOf((await getDb().items.get(id))!))); }
    }
  });
  const before = await device.on(storedItems);
  expect(await device.mergeFile(backup)).toEqual({ added: 0, updated: 0, unchanged: ids.length, addedLinkIds: [] });
  expect(await device.on(storedItems)).toEqual(before);
});

test("a text that was put back is still known as that after a backup replaced the library", async () => {
  const { one, two, id, edit } = await pair(KINDS[0], `Ideas${JOIN}Buy milk`);
  await edit(one, () => "Ideas");
  const deleted = await one.backup();
  await edit(one, () => `Ideas${JOIN}Buy milk`);
  const restored = await one.backup();
  await two.on(async () => { await importKeepallArchiveReplace(restored); });
  await two.mergeFile(deleted);
  expect(await two.on(async () => writtenTextOf((await getDb().items.get(id))!))).toBe(`Ideas${JOIN}Buy milk`);
});

describe("pictures in a note", () => {
  const picture = (id: string) => ({ id, bytes: bytes("photo"), mimeType: "image/png" });
  const withPicture = (id: string) => `Look\n\n![Image](keepall-image:${id})`;

  test.each(["the same ID", "another ID"])("an edit wins when both libraries hold the picture under %s", async (ids) => {
    const [one, two] = [createDevice(), createDevice()];
    // The other device saved the same picture before, so it has its own ID there.
    if (ids === "another ID") await two.on(() => createImage({ assets: [picture("")] }));
    const id = await one.on(async () => {
      const note = await createNote({ content: "Look" });
      await saveNoteWithImages(note.id, { content: withPicture("upload") }, [picture("upload")]);
      return note.id;
    });
    await two.merge(one);
    const edit = (device: Device, change: (text: string) => string) => device.on(async () => {
      later();
      await updateNote(id, { content: change(writtenTextOf((await getDb().items.get(id))!)) });
    });
    const noteOn = (device: Device) => device.on(async () => writtenTextOf((await getDb().items.get(id))!).replace(/keepall-image:[\w-]+/, "keepall-image:x"));
    await edit(one, (text) => text.replace("Look", "Look at this"));
    await one.merge(two);
    await two.merge(one);
    expect([await noteOn(one), await noteOn(two)]).toEqual([withPicture("x").replace("Look", "Look at this"), withPicture("x").replace("Look", "Look at this")]);
    await edit(two, (text) => text.replace("Look at this", "See"));
    await two.merge(one);
    await one.merge(two);
    expect([await noteOn(one), await noteOn(two)]).toEqual([withPicture("x").replace("Look", "See"), withPicture("x").replace("Look", "See")]);
  });

  test("a part with a picture that was put back stays, when each library has its own ID for the picture", async () => {
    const [one, two] = [createDevice(), createDevice()];
    await two.on(() => createImage({ assets: [picture("")] }));
    const id = await one.on(async () => {
      const note = await createNote({ content: "Ideas" });
      await saveNoteWithImages(note.id, { content: `Ideas${JOIN}${withPicture("upload")}` }, [picture("upload")]);
      return note.id;
    });
    await sync(one, two);
    const textOn = (device: Device) => device.on(async () => writtenTextOf((await getDb().items.get(id))!));
    const write = (device: Device, content: string) => device.on(async () => { later(); await updateNote(id, { content }); });
    const [onOne, onTwo] = [await textOn(one), await textOn(two)];
    expect(onOne).not.toBe(onTwo);

    await write(one, "Ideas");
    await sync(one, two);
    expect([await textOn(one), await textOn(two)]).toEqual(["Ideas", "Ideas"]);
    await write(two, onTwo);
    await sync(one, two);
    const same = (text: string) => text.replace(/keepall-image:[\w-]+/, "keepall-image:x");
    expect([same(await textOn(one)), same(await textOn(two))]).toEqual([same(onOne), same(onOne)]);
    // It can still be deleted for good, by the device that didn't put it back.
    await write(one, "Ideas");
    await sync(one, two);
    expect([await textOn(one), await textOn(two)]).toEqual(["Ideas", "Ideas"]);
  });

  test("another picture at the same place on each device keeps both", async () => {
    const { one, two, id } = await pair(KINDS[0], "Look");
    const add = (device: Device, name: string) => device.on(async () => {
      later();
      await saveNoteWithImages(id, { content: withPicture("upload") }, [{ id: "upload", bytes: bytes(name), mimeType: "image/png" }]);
    });
    await add(one, "photo one");
    await add(two, "photo two");
    await sync(one, two);
    for (const device of [one, two]) expect(await device.on(() => getDb().assets.count())).toBe(2);
  });
});

describe("a document's file", () => {
  const kind = KINDS[4];
  const write = (device: Device, id: string, content: string) => device.on(async () => { later(); await updateDocument(id, { title: "a", noteContent: BASE, content }); });
  const filesOn = (device: Device) => device.on(async () => Promise.all((await storedItems()).map(async ({ id, deletedAt }) =>
    `${new TextDecoder().decode((await getDocumentOriginal(id))?.bytes)}${deletedAt === undefined ? "" : " (Trash)"}`)));

  test("five edits, each merged across, leave one item", async () => {
    const { one, two, id } = await pair(kind);
    for (let edit = 1; edit <= 5; edit += 1) {
      await write(edit % 2 ? one : two, id, `Edit ${edit}`);
      await sync(one, two);
      expect([await filesOn(one), await filesOn(two)]).toEqual([[`Edit ${edit}`], [`Edit ${edit}`]]);
      for (const device of [one, two]) expect(await device.on(() => getDb().documentAssets.count())).toBe(1);
    }
  });

  test("a file edited on both devices keeps the other version once, and a deleted version stays deleted", async () => {
    const { one, two, id } = await pair(kind);
    await write(one, id, "One");
    await write(two, id, "Two");
    await sync(one, two);
    for (const device of [one, two]) expect((await filesOn(device)).toSorted()).toEqual(["One", "Two"]);
    await one.on(async () => {
      const [version] = (await storedItems()).filter((item) => item.id !== id);
      later();
      await deleteItem(version.id);
    });
    await write(one, id, "One and two");
    await sync(one, two);
    for (const device of [one, two]) expect((await filesOn(device)).toSorted()).toEqual(["One (Trash)", "One and two"]);
  });

  test("a file that went back to an earlier one stays, and ends as one item", async () => {
    const { one, two, id } = await pair(kind);
    await write(one, id, "Two");
    const old = await one.backup();
    await sync(one, two);
    await write(one, id, "file");
    await one.mergeFile(old);
    await sync(one, two);
    expect([await filesOn(one), await filesOn(two)]).toEqual([["file"], ["file"]]);
    for (const [turn, device] of [one, two, one, one].entries()) {
      await write(device, id, turn % 2 ? "file" : "Two");
      await sync(one, two);
    }
    for (const content of ["Two", "file", "Two"]) await write(two, id, content);
    await sync(one, two);
    await two.mergeFile(old);
    expect([await filesOn(one), await filesOn(two)]).toEqual([["Two"], ["Two"]]);
  });

  test.each(["one", "two"])("a clock that runs ahead can't bring an old file back (read first by %s)", async (first) => {
    const { one, two, id } = await pair(kind);
    await two.on(async () => {
      vi.setSystemTime(now + 86_400_000);
      await assignTagToItem(id, (await createTag({ name: "Later" })).id);
      vi.setSystemTime(now);
    });
    await write(one, id, "Edited");
    await (first === "one" ? sync(two, one) : sync(one, two));
    expect([await filesOn(one), await filesOn(two)]).toEqual([["Edited"], ["Edited"]]);
  });
});

test("fifty edits without a sync still leave one text, on an old note and on one last saved by the released version", async () => {
  for (const before of [0, 130]) {
    const { one, two, id, edit } = await pair(KINDS[0], "Start");
    for (let index = 0; index < before; index += 1) await edit(one, () => `Before ${index}`);
    if (!before) {
      await edit(one, () => "Started");
      for (const device of [one, two]) await dropLists(device);
      await two.merge(one);
    }
    await sync(one, two);
    for (let index = 0; index < 50; index += 1) await edit(one, () => `Edit ${index}`);
    await sync(one, two);
    expect([await textsOn(one), await textsOn(two)]).toEqual([["Edit 49"], ["Edit 49"]]);
  }
});

test("a note with more edits than the list holds keeps both texts rather than losing one", async () => {
  const { one, two, edit } = await pair(KINDS[0], "Start");
  await edit(two, () => "Other");
  await one.merge(two);
  for (let index = 0; index <= TEXT_HISTORY_LIMIT; index += 1) await edit(one, () => `Edit ${index}`);
  await sync(one, two);
  expect((await versionsOn(two))[0]).toEqual([`Edit ${TEXT_HISTORY_LIMIT}`, "Other"]);
  // The limit, the text itself as one that may have been put back, and the mark that the list was cut.
  for (const list of await one.on(async () => (await storedItems()).map((item) => item.earlierTexts))) expect(list!.length).toBeLessThanOrEqual(TEXT_HISTORY_LIMIT + 2);
});
