import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { StepEffect } from "@/domain/agent-changes";
import { listOpenProposals, submitAgentChange, submitAgentFiles } from "@/persistence/agent-changes";
import type { AgentPairing } from "@/persistence/agent-pairings";
import { getDb } from "@/persistence/db";
import { assignTagToItem, createNote, getItem, updateNote } from "@/persistence/items";
import { createTag, listTags } from "@/persistence/tags";
import { AgentChangesReview, SuggestionSummary } from "./agent-changes-review";

afterEach(() => vi.restoreAllMocks());

const agent: AgentPairing = { id: "agent", relayUrl: "http://localhost:8787", agentName: "Codex", pairKey: new Uint8Array(32), createdAt: 1, access: "suggest" };

/** Opens the review on text files an agent suggests, and returns the IDs they'll have. */
async function reviewFiles(...names: string[]) {
  const result = await submitAgentFiles(agent, "files", { files: names.map((name) => ({ name, type: "text/plain", data: btoa(`Text of ${name}`) })) });
  const view = render(<AgentChangesReview collections={[]} tags={[]} onClose={vi.fn()} onOpenItem={vi.fn()} returnFocus={() => null} />);
  await screen.findByRole("heading", { name: names[0].replace(".txt", "") });
  return { ids: (result as { itemIds: string[] }).itemIds, view };
}
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

test("a file left out as the last decision can still be saved after Undo, and its bytes go once the review closes", async () => {
  const { ids: [id], view } = await reviewFiles("plan.txt");
  press("Don't save");
  press("Don't save");
  await screen.findByRole("heading", { name: "Review complete" });
  expect(await listOpenProposals()).toEqual([]);
  press("Undo");
  await screen.findByRole("heading", { name: "plan" });
  press("Save it");
  press("Save to library");
  await screen.findByRole("heading", { name: "Review complete" });
  expect(await getItem(id)).toMatchObject({ type: "document", title: "plan" });
  view.unmount();
  await waitFor(async () => expect(await getDb().agentFiles.count()).toBe(0));
});

test("a file that fails in Apply the rest stays in the review, says why, and can be tried again", async () => {
  const { ids } = await reviewFiles("one.txt", "two.txt");
  press("Next item");
  await screen.findByRole("heading", { name: "two" });
  press("Save to library");
  await screen.findByRole("button", { name: "Apply the rest as suggested" });
  vi.spyOn(getDb().documentAssets, "add").mockRejectedValueOnce(new Error("Storage is full."));
  press("Apply the rest as suggested");
  expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't save one.txt: Storage is full.");
  expect(await getItem(ids[0])).toBeNull();
  press("Apply the rest as suggested");
  await screen.findByRole("heading", { name: "Review complete" });
  expect(await getItem(ids[0])).toMatchObject({ title: "one" });
});

test("Undo goes back to the review the decision was made in, after another agent's review opened", async () => {
  const result = await submitAgentFiles(agent, "files", { files: [{ name: "plan.txt", type: "text/plain", data: btoa("Plan") }] });
  const [id] = (result as { itemIds: string[] }).itemIds;
  const note = await createNote({ title: "Other agent's note", content: "Body" });
  await submitAgentChange({ ...agent, id: "second", agentName: "Claude" }, "tag", "tag_items", { item_id: note.id, tags: "later" });
  render(<AgentChangesReview collections={[]} tags={[]} onClose={vi.fn()} onOpenItem={vi.fn()} returnFocus={() => null} />);
  await screen.findByRole("heading", { name: "plan" });
  press("Don't save");
  press("Don't save");
  await screen.findByRole("heading", { name: "Other agent's note" });
  press("Undo");
  await screen.findByRole("heading", { name: "plan" });
  press("Save it");
  press("Save to library");
  await waitFor(async () => expect(await getItem(id)).toMatchObject({ title: "plan" }));
  // Then the other agent's review, still whole.
  await screen.findByRole("heading", { name: "Other agent's note" });
  expect(await listOpenProposals()).toHaveLength(1);
});

test("a new suggestion for an item decided a moment ago comes up in the same review", async () => {
  const [one, two] = [await createNote({ title: "One", content: "1" }), await createNote({ title: "Two", content: "2" })];
  await submitAgentChange(agent, "r1", "tag_items", { item_ids: [one.id, two.id], tags: "first" });
  render(<AgentChangesReview collections={[]} tags={[]} onClose={vi.fn()} onOpenItem={vi.fn()} returnFocus={() => null} />);
  await screen.findByRole("heading", { name: "One" });
  press("Apply changes");
  await screen.findByRole("heading", { name: "Two" });
  await submitAgentChange(agent, "r2", "tag_items", { item_id: one.id, tags: "second" });
  await waitFor(() => expect(screen.getByRole("button", { name: "Previous item" })).toBeEnabled());
  press("Previous item");
  await screen.findByRole("heading", { name: "One" });
  expect(screen.getByText("+ second")).toBeInTheDocument();
});

test("opens on the proposal the overview shows, not the oldest one", async () => {
  await submitAgentFiles(agent, "files", { files: [{ name: "plan.txt", type: "text/plain", data: btoa("Plan") }] });
  const note = await createNote({ title: "Second agent's note", content: "Body" });
  const second = await submitAgentChange({ ...agent, id: "second", agentName: "Claude" }, "tag", "tag_items", { item_id: note.id, tags: "later" });
  render(<AgentChangesReview proposalId={(second as { proposalId: string }).proposalId} collections={[]} tags={[]} onClose={vi.fn()} onOpenItem={vi.fn()} returnFocus={() => null} />);
  await screen.findByRole("heading", { name: "Second agent's note" });
});

test("an item edited in another tab isn't written over, and the reviewer's own changes survive the reload", async () => {
  const note = await createNote({ title: "Mine", content: "Body" });
  await submitAgentChange(agent, "note", "add_note", { item_id: note.id, text: "Agent text" });
  await submitAgentChange(agent, "tag", "tag_items", { item_id: note.id, tags: ["wanted", "unwanted"] });
  render(<AgentChangesReview collections={[]} tags={[]} onClose={vi.fn()} onOpenItem={vi.fn()} returnFocus={() => null} />);
  await screen.findByRole("heading", { name: "Mine" });
  press("Remove tag unwanted");
  await updateNote(note.id, { content: "Edited by me" });
  await assignTagToItem(note.id, (await createTag({ name: "mine" })).id);
  press("Apply changes");
  expect(await screen.findByRole("alert")).toHaveTextContent("This item changed while you were reviewing it, so nothing was applied.");
  expect(await getItem(note.id)).toMatchObject({ content: "Edited by me" });

  // The review shows the item as it is now, still without the tag the reviewer took off.
  await screen.findByRole("button", { name: "Remove tag mine" });
  await screen.findByRole("button", { name: "Remove tag wanted" });
  expect(screen.queryByRole("button", { name: "Remove tag unwanted" })).toBeNull();
  press("Apply changes");
  await screen.findByRole("heading", { name: "Review complete" });
  const names = new Map((await listTags()).map((tag) => [tag.id, tag.name]));
  const saved = (await getItem(note.id))!;
  expect(saved).toMatchObject({ content: expect.stringContaining("Edited by me") });
  expect(saved.tagIds.map((id) => names.get(id)).sort()).toEqual(["mine", "wanted"]);
});

test("labels every kind of suggested change", () => {
  const effects: StepEffect[] = [
    { kind: "collection", key: "a", itemId: "i", to: "Portfolio", isNew: false },
    { kind: "collection", key: "b", itemId: "i", to: null, isNew: false },
    { kind: "tag", key: "c", itemId: "i", tag: "design", op: "add" },
    { kind: "tag", key: "d", itemId: "i", tag: "old", op: "remove" },
    { kind: "note", key: "e", itemId: "i", before: "", after: "Hi" },
    { kind: "trash", key: "f", itemId: "i" },
    { kind: "rename", key: "g", from: "Misc", to: "Inbox" },
    { kind: "create", key: "h", itemId: "i" },
  ];
  render(<SuggestionSummary agentName="Codex" effects={effects} reasons={["Looks like a portfolio piece"]} />);
  expect(screen.getByRole("region", { name: "What Codex suggested" })).toBeInTheDocument();
  expect(screen.getByText("→ Portfolio · → Unsorted · + design · − old · Note · Trash · Misc → Inbox · Save as a new item")).toBeInTheDocument();
  expect(screen.getByText("“Looks like a portfolio piece”")).toBeInTheDocument();
});
