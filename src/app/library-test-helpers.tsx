// Shared mocks, fixtures and helpers for the library-*.test.tsx files. Import it
// before ./library so its vi.mock calls register first.
import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import { buildLink } from "@/domain/link";
import { buildNote } from "@/domain/note";
import type { Item } from "@/domain/item";
import type { ReactNode } from "react";

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(600);
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

// jsdom has no layout. Masonry measurement and windowing are covered in e2e.
vi.mock("./library-masonry", () => ({
  LibraryMasonry: ({ items, renderItem }: { items: Item[]; renderItem: (item: Item) => ReactNode }) => (
    <ul>{items.map(item => renderItem(item))}</ul>
  ),
}));

export function pickTopMenu(menuLabel: string, optionLabel: string) {
  fireEvent.click(
    screen.getByRole("combobox", { name: new RegExp(`^${menuLabel}:`) }),
  );
  const option = screen.getByRole("option", {
    name: new RegExp(`^${optionLabel}`),
  });
  fireEvent.pointerDown(option, { pointerType: "mouse", button: 0 });
  fireEvent.click(option, { detail: 1 });
}

vi.mock("@/persistence/items", () => ({
  clearCollectionsOnItems: vi.fn(),
  clearCollectionOnItem: vi.fn(),
  listItems: vi.fn(),
  listTrashedItems: vi.fn(async () => []),
  // Made of the mocked lists. Without a revision, returning to the tab always reloads.
  getLibraryRevision: vi.fn(async () => undefined),
  loadLibrary: async () => {
    const [store, { listTags }, { listCollections }, { getLibraryPreferences }] = await Promise.all([
      import("@/persistence/items"), import("@/persistence/tags"), import("@/persistence/collections"), import("@/persistence/library-preferences"),
    ]);
    const [items, tags, collections, preferences, trashed] = await Promise.all([
      store.listItems(), listTags(), listCollections(), getLibraryPreferences(), store.listTrashedItems(),
    ]);
    return { items, trashed, tags, collections, preferences, documentRevision: "initial", revision: undefined };
  },
  restoreItem: vi.fn(),
  restoreItems: vi.fn(),
  permanentlyDeleteItem: vi.fn(),
  emptyTrash: vi.fn(),
  deleteItem: vi.fn(),
  saveNoteWithImages: vi.fn(),
  updateLink: vi.fn(),
  updateImage: vi.fn(),
  appendImageAssetsToItem: vi.fn(),
  replaceImageAssetAtIndex: vi.fn(),
  assignTagToItem: vi.fn(),
  unassignTagFromItem: vi.fn(),
  assignCollectionToItem: vi.fn(),
}));

vi.mock("./enrich-link-preview", () => ({
  enrichLinkPreview: vi.fn(),
}));

vi.mock("./wake-link-preview-retries", () => ({
  wakeLinkPreviewRetries: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("./preview-enrich-coordinator", () => ({
  startPreviewWelcomeBatch: vi.fn().mockResolvedValue(undefined),
  resumePreviewWelcomeBatch: vi.fn().mockResolvedValue(undefined),
  subscribePreviewEnrichProgress: vi.fn(() => () => {}),
  subscribePreviewViewportBudgetCapped: vi.fn(() => () => {}),
  requestPreviewEnrichViewport: vi.fn(),
  requestManualPreviewEnrich: vi.fn().mockResolvedValue(undefined),
  clearPendingViewportPreviewEnrich: vi.fn(),
  pausePreviewEnrichForNavigation: vi.fn(),
  setViewportPreviewEnrichEnabled: vi.fn(),
}));

vi.mock("@/persistence/tags", () => ({
  listTags: vi.fn(),
  createTag: vi.fn(),
  deleteTag: vi.fn(),
}));

vi.mock("@/persistence/collections", () => ({
  listCollections: vi.fn(),
  createCollection: vi.fn(),
  renameCollection: vi.fn(),
  deleteCollection: vi.fn(),
  pinItemInCollection: vi.fn(),
  unpinItemInCollection: vi.fn(),
}));

vi.mock("@/persistence/library-preferences", () => ({
  // Default for describe blocks that do not set it themselves.
  getLibraryPreferences: vi.fn(async () => ({ id: "library", pinnedCollectionIds: [] })),
  movePinnedCollectionBefore: vi.fn(),
  pinCollection: vi.fn(),
  unpinCollection: vi.fn(),
}));

export const note = buildNote({ content: "A persisted note" }, { id: "n1", now: 1 });
export const link = buildLink(
  { url: "https://example.com/old" },
  { id: "l1", now: 1 },
);

export async function clickItemAction(name: string, item?: HTMLElement) {
  if (!screen.queryByRole("menuitem", { name })) {
    const trigger = item
      ? within(item).getByRole("button", { name: /^Actions for / })
      : (await screen.findAllByRole("button", { name: /^Actions for / }))[0];
    fireEvent.click(trigger);
  }
  fireEvent.click(await screen.findByRole("menuitem", { name }));
}

export function sidebar() {
  return screen.getByRole("complementary", { name: "Sidebar" });
}

export async function openJumpPalette(row: "Collections" | "Tags") {
  fireEvent.click(await within(sidebar()).findByRole("button", { name: row }));
  return screen.findByRole("dialog", { name: "Jump to a collection or tag" });
}

export async function jumpTo(row: "Collections" | "Tags", name: string) {
  const palette = await openJumpPalette(row);
  fireEvent.click(await within(palette).findByRole("option", { name: new RegExp(`^${name}`) }));
}

export function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}
