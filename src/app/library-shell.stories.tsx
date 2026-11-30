import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import type { Collection } from "@/domain/collection";
import type { Tag } from "@/domain/tag";
import { LibraryShell } from "./library-shell";
import type { LibrarySidebarCounts } from "./library-sidebar-counts";

// Invented collections and tags for the sidebar.
const collections: Collection[] = [
  { id: "collection-reading", name: "Reading list", createdAt: 1_700_000_000_000, pinnedItemIds: [] },
  { id: "collection-moodboard", name: "Moodboard", createdAt: 1_700_000_000_000, pinnedItemIds: [] },
  { id: "collection-recipes", name: "Weeknight recipes", createdAt: 1_700_000_000_000, pinnedItemIds: [] },
];

const tags: Tag[] = Array.from({ length: 28 }, (_, index) => ({ id: `tag-${index}`, name: `Tag ${index + 1}`, createdAt: 1_700_000_000_000 }));

const counts: LibrarySidebarCounts = {
  all: 877,
  unsorted: 17,
  pdfDocuments: 0,
  byType: { link: 0, note: 0, image: 0, video: 0, document: 0 },
  byCollectionId: { "collection-reading": 148, "collection-moodboard": 21, "collection-recipes": 6 },
  byTagId: {},
};

const meta = {
  title: "Library/LibraryShell",
  component: LibraryShell,
  parameters: { layout: "fullscreen" },
  args: {
    panelOpen: true,
    panelReady: true,
    onPanelOpenChange: fn(),
    browseCollectionId: null,
    browseUnsorted: false,
    trashCount: 14,
    browseType: null,
    browseTagId: null,
    collections: [...collections, ...Array.from({ length: 23 }, (_, index) => ({ id: `collection-extra-${index}`, name: `Collection ${index + 1}`, createdAt: 1_700_000_000_000, pinnedItemIds: [] }))],
    pinnedCollectionIds: collections.map((collection) => collection.id),
    tags,
    sidebarCounts: counts,
    dropTargetCollectionId: null,
    collectionManageError: null,
    dragError: null,
    mutationBusy: false,
    onGoHome: fn(),
    onGoAll: fn(),
    onGoUnsorted: fn(),
    onGoCollection: fn(),
    onGoTag: fn(),
    onCollectionDragOver: fn(),
    onCollectionDragLeave: fn(),
    onCollectionDrop: fn(),
    onRenameCollection: fn(),
    onTogglePinnedCollection: fn(),
    onMovePinnedCollection: fn(),
    onDeleteCollection: fn(),
    onDeleteTag: fn(),
  },
  decorators: [(Story) => (
    // oxlint-disable-next-line design-system/no-rebuilt-primitives -- a full-viewport story frame for the sidebar, not an overlay.
    <div className="fixed inset-0 flex min-h-0 overflow-hidden bg-bg-shell py-2.5 pe-2.5">
      <Story />
      <main className="min-w-0 flex-1 rounded-panel bg-bg-canvas" />
    </div>
  )],
} satisfies Meta<typeof LibraryShell>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every row shares one icon column, label start and count edge. */
export const Expanded: Story = {};

/** The current destination is a pinned collection. */
export const PinnedActive: Story = { args: { browseCollectionId: "collection-reading" } };

/** Icon rail. */
export const Collapsed: Story = { args: { panelOpen: false } };
