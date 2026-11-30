import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";
import type { Item } from "@/domain/item";
import { AgentsPanel } from "./agents-panel";

const now = Date.UTC(2026, 10, 21, 15, 0);
const link = (id: string, title: string, url: string) =>
  ({ id, type: "link", title, url, noteContent: "", previewTitle: "", previewDescription: "", previewImageUrl: "", previewAssetId: null, previewStatus: "failed", tagIds: [], collectionIds: [], createdAt: 1, updatedAt: 1 }) as unknown as Item;
const note = (id: string, title: string, content: string) => ({ id, type: "note", title, content, tagIds: [], collectionIds: [], createdAt: 1, updatedAt: 1 }) as unknown as Item;
const minutes = (count: number) => now - count * 60_000;

const meta = {
  title: "Settings/AgentsPanel",
  component: AgentsPanel,
  args: {
    now,
    busy: null,
    status: null,
    proposals: [{
      id: "proposal-1", agentName: "claude-code", createdAt: minutes(4),
      requests: [
        { id: "r1", summary: { kind: "move", items: { titles: ["Studio grid study"], more: 6 }, to: "Portfolio inspo", isNew: true } },
        { id: "r2", summary: { kind: "tag", items: { titles: ["Dashboard sidebar"], more: 3 }, add: ["dashboards", "dark mode"], remove: [] } },
        { id: "r3", summary: { kind: "note", title: "Type scale notes", text: "Use the 1.25 ratio for headings", replace: false } },
        { id: "r4", summary: { kind: "trash", items: { titles: ["Old landing page"], more: 0 } } },
      ],
    }],
    activities: [
      {
        id: "review-1", agentName: "claude-code", createdAt: minutes(2), undoable: ["e2", "e1"],
        summary: [{ kind: "moved", count: 2, to: "Portfolio inspo" }, { kind: "tagged", count: 3, tags: { names: ["interviews", "career"], more: 0 } }],
        items: [
          { item: link("a", "Studio grid study", "https://studio.example/grid"), changes: [{ kind: "moved", to: "Portfolio inspo" }, { kind: "tagAdded", tag: "interviews" }], entryId: "e1", undone: false, alone: true },
          { item: link("b", "Type scale notes", "https://type.example/scale"), changes: [{ kind: "moved", to: "Portfolio inspo" }, { kind: "tagAdded", tag: "career" }], entryId: "e2", undone: false, alone: true },
          { item: note("c", "Palette ideas", "Warm neutrals"), changes: [{ kind: "tagAdded", tag: "interviews" }], entryId: "e2", undone: false, alone: false },
        ],
      },
      {
        id: "call-1", agentName: "codex", createdAt: minutes(180), undoable: [], undoneAt: minutes(170),
        summary: [{ kind: "renamed", from: "Misc", to: "Inbox" }], items: [], undoKept: [{ kind: "itemEdited", title: "Hero ideas" }],
      },
    ],
    pairings: [
      { id: "p1", agentName: "Claude Code", createdAt: minutes(60 * 24 * 3), lastUsedAt: minutes(4), access: "suggest" },
      { id: "p2", agentName: "Codex", createdAt: minutes(60 * 30), lastUsedAt: minutes(42), access: "change" },
    ],
    onUndo: fn(), onAccess: fn(), onDisconnect: fn(),
  },
  decorators: [(Story) => <div className="grid max-w-3xl gap-4 bg-bg-canvas p-4"><Story /></div>],
} satisfies Meta<typeof AgentsPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WaitingForReview: Story = {
  play: async ({ canvas, args }) => {
    await canvas.getByRole("button", { name: "Undo all" }).click();
    await expect(args.onUndo).toHaveBeenCalledWith(["e2", "e1"], "review-1");
    await canvas.getByText("Show all 3 items").click();
    await expect(canvas.getByText("→ Portfolio inspo · + interviews")).toBeVisible();
    await expect(canvas.getByText('Move "Studio grid study" and 6 more to "Portfolio inspo" (new collection)')).toBeVisible();
    await expect(canvas.getByText("Tagged 3 items: “interviews”, “career”")).toBeVisible();
  },
};

export const AfterDisconnect: Story = {
  args: { status: { text: "Disconnected Codex. It can't reach this library any more. Its past changes stay listed with Undo." } },
};

export const Empty: Story = { args: { proposals: [], activities: [], pairings: [] } };
