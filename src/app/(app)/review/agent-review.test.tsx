import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { listOpenProposals, submitAgentChange } from "@/persistence/agent-changes";
import type { AgentPairing } from "@/persistence/agent-pairings";
import { createNote, getItem } from "@/persistence/items";
import { AgentReview } from "./agent-review";

const backup = vi.hoisted(() => ({ run: async () => {} }));
vi.mock("@/persistence/backup-settings", async (original) => ({
  ...await original<object>(), getBackupFolderSettings: async () => ({ enabled: true }), saveFolderBackup: () => backup.run(),
}));

const agent: AgentPairing = { id: "agent", relayUrl: "http://localhost:8787", agentName: "Codex", pairKey: new Uint8Array(32), createdAt: 1, access: "suggest" };

test("a suggestion that arrives while Apply all backs up isn't applied unseen", async () => {
  const note = await createNote({ title: "Mine", content: "Body" });
  await submitAgentChange(agent, "tag", "tag_items", { item_id: note.id, tags: "later" });
  backup.run = async () => { await submitAgentChange(agent, "trash", "move_to_trash", { item_id: note.id }); };
  render(<AgentReview />);
  fireEvent.click(await screen.findByRole("button", { name: /^Apply/ }));
  await screen.findByRole("button", { name: "Undo" });
  expect((await getItem(note.id))?.tagIds).toHaveLength(1);
  expect((await listOpenProposals()).map((proposal) => proposal.requests.map((entry) => entry.id))).toEqual([["trash"]]);
});
