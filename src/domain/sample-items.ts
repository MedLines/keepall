/**
 * Sample items a new visitor can add from the empty library to see what Keepall does. Each sample has a fixed
 * id, so adding them twice never duplicates one, a sample in Trash comes back instead of being saved again,
 * and analytics can leave them out of save counts.
 */

/** The tag every sample carries, so the samples are easy to find and remove. */
export const SAMPLE_TAG_NAME = "sample";

export type SampleKey = "welcome" | "checklist" | "localFirst" | "indexedDb" | "pkm" | "libraryImage" | "collectionsImage";

/** Fixed item ids, valid UUIDs so analytics paths still replace them with `:id`. */
export const SAMPLE_ITEM_IDS: Readonly<Record<SampleKey, string>> = {
  welcome: "5a3b1e00-6b0c-4c7a-9d10-000000000001",
  checklist: "5a3b1e00-6b0c-4c7a-9d10-000000000002",
  localFirst: "5a3b1e00-6b0c-4c7a-9d10-000000000003",
  indexedDb: "5a3b1e00-6b0c-4c7a-9d10-000000000004",
  pkm: "5a3b1e00-6b0c-4c7a-9d10-000000000005",
  libraryImage: "5a3b1e00-6b0c-4c7a-9d10-000000000006",
  collectionsImage: "5a3b1e00-6b0c-4c7a-9d10-000000000007",
};

const SAMPLE_ID_SET = new Set(Object.values(SAMPLE_ITEM_IDS));

export function isSampleItemId(id: string): boolean {
  return SAMPLE_ID_SET.has(id);
}

/** The words of the samples, in the interface language. */
export type SampleItemText = {
  collectionName: string;
  welcomeTitle: string;
  welcomeContent: string;
  checklistTitle: string;
  checklistContent: string;
  localFirstTitle: string;
  indexedDbTitle: string;
  pkmTitle: string;
  libraryImageTitle: string;
  libraryImageCaption: string;
  collectionsImageTitle: string;
  collectionsImageCaption: string;
};

type SampleBase = { key: SampleKey; id: string; inCollection: boolean };
export type SampleNoteSpec = SampleBase & { type: "note"; title: string; content: string };
export type SampleLinkSpec = SampleBase & { type: "link"; title: string; url: string };
/** `path` is an image Keepall serves from its own public folder. */
export type SampleImageSpec = SampleBase & { type: "image"; title: string; caption: string; path: string; fileName: string };
export type SampleItemSpec = SampleNoteSpec | SampleLinkSpec | SampleImageSpec;

/**
 * The samples, oldest first: the welcome note is created last so it tops the newest-first library. Some sit in
 * the sample collection and some stay in Unsorted, so both show.
 */
export function buildSampleItemSpecs(text: SampleItemText): SampleItemSpec[] {
  const id = SAMPLE_ITEM_IDS;
  return [
    { key: "collectionsImage", id: id.collectionsImage, inCollection: false, type: "image", title: text.collectionsImageTitle, caption: text.collectionsImageCaption, path: "/marketing/app-collections-overview.webp", fileName: "keepall-collections.webp" },
    { key: "libraryImage", id: id.libraryImage, inCollection: true, type: "image", title: text.libraryImageTitle, caption: text.libraryImageCaption, path: "/marketing/app-library.webp", fileName: "keepall-library.webp" },
    { key: "pkm", id: id.pkm, inCollection: false, type: "link", title: text.pkmTitle, url: "https://en.wikipedia.org/wiki/Personal_knowledge_management" },
    { key: "indexedDb", id: id.indexedDb, inCollection: true, type: "link", title: text.indexedDbTitle, url: "https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API" },
    { key: "localFirst", id: id.localFirst, inCollection: true, type: "link", title: text.localFirstTitle, url: "https://www.inkandswitch.com/local-first/" },
    { key: "checklist", id: id.checklist, inCollection: false, type: "note", title: text.checklistTitle, content: text.checklistContent },
    { key: "welcome", id: id.welcome, inCollection: true, type: "note", title: text.welcomeTitle, content: text.welcomeContent },
  ];
}
