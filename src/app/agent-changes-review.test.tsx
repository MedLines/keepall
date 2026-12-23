import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { StepEffect } from "@/domain/agent-changes";
import { listOpenProposals, submitAgentFiles } from "@/persistence/agent-changes";
import type { AgentPairing } from "@/persistence/agent-pairings";
import { getDb } from "@/persistence/db";
import { getItem } from "@/persistence/items";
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
