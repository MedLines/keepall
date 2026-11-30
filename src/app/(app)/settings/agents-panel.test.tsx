import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { AgentsPanel, type AgentsPanelProps } from "./agents-panel";

const now = Date.UTC(2026, 10, 27, 12);
const base: AgentsPanelProps = { proposals: [], activities: [], pairings: [], busy: null, status: null, now, onUndo: vi.fn(), onAccess: vi.fn(), onDisconnect: vi.fn() };
const requests = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `r${index}`, summary: `Request ${index}` }));
const note = (id: string) => ({ id, type: "note", title: `Note ${id}`, content: "", format: "plain", createdAt: now, updatedAt: now, collectionIds: [], tagIds: [] }) as never;

test("counts what a proposal holds beyond the first three requests", () => {
  render(<AgentsPanel {...base} proposals={[{ id: "p", agentName: "codex", createdAt: now, requests: requests(5) }]} />);
  expect(screen.getByRole("heading", { name: "Codex suggests 5 changes" })).toBeInTheDocument();
  expect(screen.getByText("and 2 more")).toBeInTheDocument();
});

test("names a single changed item in the singular", () => {
  render(<AgentsPanel {...base} activities={[{
    id: "a", agentName: "codex", createdAt: now, summary: [{ kind: "tagged", count: 1, tags: { names: [null], more: 0 } }], undoable: ["e"],
    items: [{ item: note("n"), changes: [{ kind: "tagAdded", tag: null }], entryId: "e", undone: false, alone: true }],
  }]} />);
  expect(screen.getByText("Show the item")).toBeInTheDocument();
  expect(screen.getByText("Tagged 1 item: “tag”")).toBeInTheDocument();
  expect(screen.getByText("+ tag")).toBeInTheDocument();
});

test("shows suggestions and undo notes saved as English before Keepall kept them as data", () => {
  render(<AgentsPanel {...base} proposals={[{ id: "p", agentName: "codex", createdAt: now, requests: [{ id: "r", summary: 'Move "Old" to Trash' }] }]} activities={[{
    id: "a", agentName: "codex", createdAt: now, summary: [], undoable: [], undoneAt: now, items: [], undoKept: ["Kept the new tag \"x\" because items use it"],
  }]} />);
  expect(screen.getByText('Move "Old" to Trash')).toBeInTheDocument();
  expect(screen.getByText('Kept the new tag "x" because items use it')).toBeInTheDocument();
});
