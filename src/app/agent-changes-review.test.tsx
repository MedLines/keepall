import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import type { StepEffect } from "@/domain/agent-changes";
import { SuggestionSummary } from "./agent-changes-review";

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
