import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";
import { planChanges } from "@/domain/agent-changes";
import { groupEffects, type ItemDigest } from "@/domain/agent-review";
import type { Item } from "@/domain/item";
import { AgentReviewPanel, AgentReviewResult } from "./agent-review-panel";

const now = Date.UTC(2026, 10, 21, 15, 0);
const link = (id: string, title: string, url: string) =>
  ({ id, type: "link", title, url, noteContent: "", previewTitle: "", previewDescription: "", previewImageUrl: "", previewAssetId: null, previewStatus: "failed", tagIds: [], collectionIds: [], createdAt: 1, updatedAt: 1 }) as unknown as Item;
const note = (id: string, title: string, content: string) => ({ id, type: "note", title, content, tagIds: [], collectionIds: [], createdAt: 1, updatedAt: 1 }) as unknown as Item;
const items = [
  link("grid", "Studio grid study", "https://studio.example/grid"),
  link("type", "Type scale notes", "https://type.example/scale"),
  link("dash", "Dark dashboard", "https://ui.example/dashboard"),
  note("palette", "Palette ideas", "Warm neutrals with one saturated accent."),
  note("junk", "test", "asdf"),
];
let id = 0;
const plan = planChanges({ items, collections: [], tags: [] }, [
  { id: "r1", request: { kind: "move", itemIds: ["grid", "type", "dash", "palette"], collection: "Portfolio inspo" } },
  { id: "r2", request: { kind: "tag", itemIds: ["grid", "dash"], add: ["dark ui", "layout"], remove: [] } },
  { id: "r3", request: { kind: "note", itemId: "palette", text: "About: colour ideas for the portfolio.", replace: false } },
  { id: "r4", request: { kind: "trash", itemIds: ["junk"] } },
], { now, newId: () => `id-${(id += 1)}` });
const groups = groupEffects(plan.steps.map((step) => ({ ...step, reason: step.id === "r2" ? "Both use dark, card-based layouts." : undefined })));

const meta = {
  title: "Agents/AgentReviewPanel",
  component: AgentReviewPanel,
  args: {
    agentName: "Claude Code", createdAt: now - 3 * 60_000, now, groups, items: Object.fromEntries(items.map((item) => [item.id, item])),
    conflicts: [], excluded: new Set<string>(), backupFolder: true, busy: false,
    onToggle: fn(), onReview: fn(), onApply: fn(), onDecline: fn(),
  },
  decorators: [(Story) => <div className="max-w-5xl bg-bg-canvas p-4"><Story /></div>],
} satisfies Meta<typeof AgentReviewPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllChanges: Story = {
  play: async ({ canvas, args }) => {
    await canvas.getAllByRole("button", { name: "Leave out all" })[0].click();
    await expect(args.onToggle).toHaveBeenCalled();
    await canvas.getByRole("button", { name: /^Apply/ }).click();
    await expect(args.onApply).toHaveBeenCalled();
    await canvas.getByRole("button", { name: "Review “Studio grid study”" }).click();
    await expect(args.onReview).toHaveBeenCalledWith("grid", expect.anything());
  },
};
export const SomeUnticked: Story = { args: { excluded: new Set(["dash#tag:add:dark ui", "junk#trash"]) } };
export const WithConflict: Story = {
  args: { conflicts: [{ kind: "changed", title: "Type scale notes" }] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('"Type scale notes" changed in Keepall after this was suggested')).toBeVisible();
  },
};
export const Applying: Story = { args: { busy: true } };

const markdownNote = { ...note("plan", "Studio site refresh", "# Studio site refresh\n\n## Goals\n- [ ] Draft the palette"), format: "markdown" } as unknown as Item;
const changed: ItemDigest[] = [
  { item: { ...markdownNote, content: "# Studio site refresh\n\n## Goals\n- [x] Draft the palette\n\n## Update\n- Two grids use 12 columns." } as unknown as Item, before: markdownNote, changes: [{ kind: "note" }] },
  { item: link("new", "Grid systems in practice", "https://grids.example/practice"), before: null, changes: [{ kind: "saved" }] },
  { item: { ...items[4], deletedAt: 5 } as unknown as Item, before: items[4], changes: [{ kind: "trashed" }] },
  ...Array.from({ length: 22 }, (_, index): ItemDigest => {
    const item = link(`ref-${index}`, `Interface reference ${index + 1}`, `https://ref${index}.example/`);
    return { item, before: item, changes: [{ kind: "moved", to: "Portfolio inspo" }, ...(index % 3 ? [] : [{ kind: "tagAdded" as const, tag: "dark ui" }])] };
  }),
];
const appliedOutcome = { agentName: "Claude Code", applied: 25, skipped: [], backup: { status: "saved" as const }, undone: null, declined: false, items: changed };

/** After applying: every item the change touched or saved, each opening its page; Trash isn't linked. */
export const AppliedWithItems: Story = {
  render: () => <AgentReviewResult busy={false} onUndo={fn()} outcome={appliedOutcome} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { name: "The 25 items this changed" })).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Grid systems in practice" })).toBeVisible();
    await expect(canvas.queryByRole("link", { name: "test" })).toBeNull();
    await expect(canvas.getByRole("button", { name: "Compare the note on “Studio site refresh”" })).toBeVisible();
  },
};
export const AppliedThenUndone: Story = {
  render: () => <AgentReviewResult busy={false} outcome={{ ...appliedOutcome, undone: { kept: [] } }} />,
};

export const Applied: Story = {
  render: () => (
    <AgentReviewResult
      busy={false}
      onUndo={fn()}
      outcome={{ agentName: "Claude Code", applied: 9, skipped: [
        { text: 'Move "test" to Trash', reason: "Not chosen", summary: { kind: "trash", items: { titles: ["test"], more: 0 } }, why: { kind: "notChosen" } },
        { text: 'Rename collection "Misc" to "Inbox"', reason: 'A collection named "Inbox" already exists. Move its items instead.', summary: { kind: "rename", from: "Misc", to: "Inbox" }, why: { kind: "issues", issues: [{ kind: "collectionExists", name: "Inbox" }] } },
      ], backup: { status: "saved" }, undone: null, declined: false }}
    />
  ),
};
