// Shared mocks and helpers for the capture-host*.test.tsx files. Import it
// before ./capture-host so its vi.mock calls register first.
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, vi } from "vitest";
import { applyItemOrg } from "@/persistence/apply-item-org";
import { listCollections } from "@/persistence/collections";
import { createOrReuseImage, createOrReuseLink, createNote, createImage, findImageByAssetPayloads, findLinkByNormalizedUrl, clearCollectionOnItem, listItems, replaceItemTagsByNames, updateLink } from "@/persistence/items";
import { listTags } from "@/persistence/tags";
import { getLibraryPreferences } from "@/persistence/library-preferences";
import { importFiles } from "@/persistence/file-import";
import { createDocument } from "@/persistence/documents";
import { CaptureHost } from "./capture-host";
import { enrichLinkPreview } from "./enrich-link-preview";
import { readClipboardImageAndText } from "./read-clipboard-capture";
import { prepareLocalVideo } from "./prepare-local-video";
import { setCaptureCollectionName } from "./capture-events";

vi.mock("@/persistence/items", () => ({
  createNote: vi.fn(),
  createLink: vi.fn(),
  createImage: vi.fn(),
  createOrReuseLink: vi.fn(),
  createOrReuseImage: vi.fn(),
  updateLink: vi.fn(),
  findLinkByNormalizedUrl: vi.fn(),
  findImageByAssetPayloads: vi.fn(),
  clearCollectionOnItem: vi.fn(),
  listItems: vi.fn(),
  replaceItemTagsByNames: vi.fn(),
}));

vi.mock("@/persistence/apply-item-org", () => ({
  applyItemOrg: vi.fn(),
}));

vi.mock("@/persistence/tags", () => ({
  listTags: vi.fn(),
  createTag: vi.fn(),
}));

vi.mock("@/persistence/collections", () => ({
  listCollections: vi.fn(),
  createCollection: vi.fn(),
}));

vi.mock("@/persistence/library-preferences", () => ({
  getLibraryPreferences: vi.fn(),
}));

vi.mock("@/persistence/file-import", () => ({ importFiles: vi.fn() }));
vi.mock("@/persistence/documents", () => ({ createDocument: vi.fn() }));

vi.mock("./enrich-link-preview", () => ({
  enrichLinkPreview: vi.fn(),
}));

vi.mock("./read-clipboard-capture", () => ({
  readClipboardImageAndText: vi.fn(),
}));

vi.mock("./prepare-local-video", () => ({
  prepareLocalVideo: vi.fn(),
}));

export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

// Scoped by name: a dialog that just closed (bulk import, a confirmation)
// stays mounted with role="dialog" until its exit transition ends.
export function pickVideo(file: File) {
  const input = screen.getByRole("dialog", { name: "Save to Keepall" }).querySelector(
    'input[data-capture-files]',
  ) as HTMLInputElement;
  fireEvent.change(input, { target: { files: [file] } });
}

export async function openDraft(text: string) {
  render(<CaptureHost />);
  fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
  const input = await screen.findByLabelText("Link, note, or image");
  await waitFor(() => expect(input).not.toBeDisabled());
  fireEvent.change(input, { target: { value: text } });
  return input;
}

export function resetCaptureHostMocks() {
  vi.mocked(createDocument).mockReset();
  vi.mocked(createImage).mockReset();
  setCaptureCollectionName(null);
  vi.mocked(createNote).mockReset();
  vi.mocked(createOrReuseLink).mockReset();
  vi.mocked(createOrReuseImage).mockReset();
  vi.mocked(updateLink).mockReset();
  vi.mocked(findLinkByNormalizedUrl).mockReset();
  vi.mocked(findLinkByNormalizedUrl).mockResolvedValue(null);
  vi.mocked(findImageByAssetPayloads).mockReset();
  vi.mocked(findImageByAssetPayloads).mockResolvedValue(null);
  vi.mocked(clearCollectionOnItem).mockReset();
  vi.mocked(listItems).mockReset();
  vi.mocked(listItems).mockResolvedValue([]);
  vi.mocked(replaceItemTagsByNames).mockReset();
  vi.mocked(applyItemOrg).mockReset();
  vi.mocked(applyItemOrg).mockResolvedValue(undefined);
  vi.mocked(listTags).mockReset();
  vi.mocked(listTags).mockResolvedValue([]);
  vi.mocked(listCollections).mockReset();
  vi.mocked(listCollections).mockResolvedValue([]);
  vi.mocked(getLibraryPreferences).mockReset();
  vi.mocked(getLibraryPreferences).mockResolvedValue({
    id: "library",
    pinnedCollectionIds: [],
  });
  vi.mocked(enrichLinkPreview).mockReset();
  vi.mocked(readClipboardImageAndText).mockReset();
  vi.mocked(readClipboardImageAndText).mockResolvedValue({
    image: null,
    text: "",
  });
  vi.mocked(prepareLocalVideo).mockReset();
  vi.mocked(importFiles).mockReset();
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
}
