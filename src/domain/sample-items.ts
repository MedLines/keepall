/**
 * Sample items a new visitor can add from the empty library to see what Keepall does. Each sample has a fixed
 * id, so adding them twice never duplicates one, a sample in Trash comes back instead of being saved again,
 * and analytics can leave them out of save counts.
 */

/** The tag every sample carries, so the samples are easy to find and remove. */
export const SAMPLE_TAG_NAME = "sample";

export type SampleKey =
  | "welcome" | "checklist" | "greatWave" | "bauhaus" | "fallingwater" | "coast" | "landscape" | "abstract" | "video" | "pdf";

/** Fixed item ids, valid UUIDs so analytics paths still replace them with `:id`. */
export const SAMPLE_ITEM_IDS: Readonly<Record<SampleKey, string>> = {
  welcome: "5a3b1e00-6b0c-4c7a-9d10-000000000001",
  checklist: "5a3b1e00-6b0c-4c7a-9d10-000000000002",
  greatWave: "5a3b1e00-6b0c-4c7a-9d10-000000000003",
  bauhaus: "5a3b1e00-6b0c-4c7a-9d10-000000000004",
  coast: "5a3b1e00-6b0c-4c7a-9d10-000000000005",
  landscape: "5a3b1e00-6b0c-4c7a-9d10-000000000006",
  abstract: "5a3b1e00-6b0c-4c7a-9d10-000000000007",
  video: "5a3b1e00-6b0c-4c7a-9d10-000000000008",
  pdf: "5a3b1e00-6b0c-4c7a-9d10-000000000009",
  fallingwater: "5a3b1e00-6b0c-4c7a-9d10-000000000010",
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
  greatWaveTitle: string;
  bauhausTitle: string;
  fallingwaterTitle: string;
  coastTitle: string;
  landscapeTitle: string;
  abstractTitle: string;
  imageCaption: string;
  videoTitle: string;
  videoNote: string;
  pdfTitle: string;
  pdfNote: string;
};

type SampleBase = { key: SampleKey; id: string; inCollection: boolean; title: string };
export type SampleNoteSpec = SampleBase & { type: "note"; content: string };
export type SampleLinkSpec = SampleBase & { type: "link"; url: string };
/** Files are served from Keepall's own public folder. */
export type SampleImageSpec = SampleBase & { type: "image"; caption: string; path: string; fileName: string };
export type SampleVideoSpec = SampleBase & { type: "video"; note: string; path: string; posterPath: string; fileName: string };
export type SampleDocumentSpec = SampleBase & { type: "document"; note: string; path: string; fileName: string };
export type SampleItemSpec = SampleNoteSpec | SampleLinkSpec | SampleImageSpec | SampleVideoSpec | SampleDocumentSpec;
/** A sample whose content is a file Keepall serves, read before anything is written. */
export type SampleFileSpec = SampleImageSpec | SampleVideoSpec | SampleDocumentSpec;

export function isSampleFileSpec(spec: SampleItemSpec): spec is SampleFileSpec {
  return spec.type === "image" || spec.type === "video" || spec.type === "document";
}

/**
 * The samples, oldest first. The library shows the newest first, so the welcome note leads and its first rows
 * mix a picture, a link with a preview and the video. Most sit in the sample collection; the rest stay in
 * Unsorted, so both show.
 */
export function buildSampleItemSpecs(text: SampleItemText): SampleItemSpec[] {
  const id = SAMPLE_ITEM_IDS;
  return [
    { key: "bauhaus", id: id.bauhaus, inCollection: false, type: "link", title: text.bauhausTitle, url: "https://en.wikipedia.org/wiki/Bauhaus" },
    { key: "abstract", id: id.abstract, inCollection: true, type: "image", title: text.abstractTitle, caption: text.imageCaption, path: "/marketing/keepall-abstract.webp", fileName: "ink-and-plum.webp" },
    { key: "pdf", id: id.pdf, inCollection: true, type: "document", title: text.pdfTitle, note: text.pdfNote, path: "/marketing/demos/field-notes.pdf", fileName: "field-notes.pdf" },
    { key: "fallingwater", id: id.fallingwater, inCollection: true, type: "link", title: text.fallingwaterTitle, url: "https://en.wikipedia.org/wiki/Fallingwater" },
    { key: "landscape", id: id.landscape, inCollection: false, type: "image", title: text.landscapeTitle, caption: text.imageCaption, path: "/marketing/keepall-landscape.webp", fileName: "hills-at-blue-hour.webp" },
    { key: "checklist", id: id.checklist, inCollection: false, type: "note", title: text.checklistTitle, content: text.checklistContent },
    { key: "video", id: id.video, inCollection: true, type: "video", title: text.videoTitle, note: text.videoNote, path: "/marketing/demos/abstract-silk.mp4", posterPath: "/marketing/demos/abstract-silk-poster.webp", fileName: "silk-in-motion.mp4" },
    { key: "greatWave", id: id.greatWave, inCollection: true, type: "link", title: text.greatWaveTitle, url: "https://en.wikipedia.org/wiki/The_Great_Wave_off_Kanagawa" },
    { key: "coast", id: id.coast, inCollection: true, type: "image", title: text.coastTitle, caption: text.imageCaption, path: "/marketing/keepall-coast.webp", fileName: "basalt-coast.webp" },
    { key: "welcome", id: id.welcome, inCollection: true, type: "note", title: text.welcomeTitle, content: text.welcomeContent },
  ];
}
