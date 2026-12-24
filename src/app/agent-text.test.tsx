import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AgentChangeError, fileFailureText, issueText, keptText, stepText, type FileSaveFailure, type StepIssue, type StepSummary, type UndoKept } from "@/domain/agent-changes";
import type { DigestLine, ItemChange, ReviewGroupTitle } from "@/domain/agent-review";
import { SETUP_AGENTS } from "@/domain/agent-setup";
import { skipReasonText, type SkipReason } from "@/persistence/agent-changes";
import { useAgentText } from "./agent-text";

function agentText() {
  return renderHook(() => useAgentText()).result.current;
}

const one = { titles: ["Studio grid"], more: 0 };
const untitled = { titles: [null], more: 0 };
const two = { titles: ["Studio grid", null], more: 0 };
const many = { titles: ["Studio grid"], more: 4 };
const none = { titles: [], more: 0 };
const organizations = [
  { tags: [] },
  { collection: { name: "Portfolio", isNew: false }, tags: [] },
  { collection: { name: "Portfolio", isNew: true }, tags: [] },
  { tags: ["dark ui"] },
  { collection: { name: "Portfolio", isNew: false }, tags: ["dark ui", "cards"] },
  { collection: { name: "Portfolio", isNew: true }, tags: ["dark ui"] },
];
const targets = [
  { kind: "link", title: "https://studio.example/" }, { kind: "note", title: "Ideas" }, { kind: "note", title: null },
  { kind: "file", name: "grid.png" }, { kind: "files", count: 1 }, { kind: "files", count: 3 },
] as const;

// Every kind and variant of suggested change, as planning makes them.
const summaries: StepSummary[] = [
  ...[one, untitled, two, many, none].flatMap((items): StepSummary[] => [
    { kind: "move", items, to: "Portfolio", isNew: false },
    { kind: "move", items, to: "Portfolio", isNew: true },
    { kind: "move", items, to: null, isNew: false },
    { kind: "tag", items, add: ["dark ui"], remove: [] },
    { kind: "tag", items, add: [], remove: ["old"] },
    { kind: "tag", items, add: ["dark ui", "cards"], remove: ["old", "misc"] },
    { kind: "tag", items, add: [], remove: [] },
    { kind: "trash", items },
  ]),
  { kind: "noteMissing", itemId: "3f2b" },
  { kind: "note", title: "Type scale", text: "Use 1.25", replace: false },
  { kind: "note", title: null, text: "Use 1.25", replace: true },
  { kind: "rename", from: "Misc", to: "Inbox" },
  ...targets.flatMap((target) => organizations.map((organized): StepSummary => ({ kind: "save", target, organized }))),
  ...organizations.flatMap((organized) => [true, false].map((note): StepSummary => ({ kind: "alreadySaved", title: "Studio", organized, note }))),
  { kind: "saveNamed", names: "a.png, b.png" },
];

const issues: StepIssue[] = [
  { kind: "missing", itemId: "3f2b" }, { kind: "changed", title: "Studio" }, { kind: "changed", title: "" },
  { kind: "noCollection", name: "Misc" }, { kind: "collectionExists", name: "Inbox" }, { kind: "notWebAddress" },
];

const kept: UndoKept[] = [
  { kind: "itemEdited", title: "Hero ideas" }, { kind: "itemEdited", title: null }, { kind: "collectionInUse", name: "Jobs" },
  { kind: "collectionRenamed", name: "Jobs" }, { kind: "nameTaken", name: "Inbox", previous: "Misc" }, { kind: "tagInUse", name: "career" },
  { kind: "collectionGone", title: "Hero ideas", itemId: "i1" }, { kind: "collectionGone", title: null, itemId: "i1" },
  { kind: "tagsGone", title: "Hero ideas", count: 1, itemId: "i1" }, { kind: "tagsGone", title: "Hero ideas", count: 3, itemId: "i1" },
  { kind: "picturesGone", title: "Hero ideas", count: 1, itemId: "i1" }, { kind: "picturesGone", title: "Hero ideas", count: 3, itemId: "i1" },
];

const failures: FileSaveFailure[] = [
  { name: "grid.png", code: "not-waiting", reason: "The file is no longer waiting in this browser. Ask the agent to save it again." },
  { name: "a.mov, b.mov", code: "failed", reason: "This video can't be read." },
  { name: "c.pdf", code: "unknown", reason: "Couldn't save this file." },
  { name: "d.pdf", code: "not-waiting", reason: "The file is no longer waiting in this browser. Ask the agent to save it again.", inTrash: true },
  { name: "e.mov", code: "failed", reason: "This video can't be read.", inTrash: true },
];

describe("agent text in the interface language", () => {
  it("says every suggested change exactly as agents read it", () => {
    const text = agentText();
    for (const summary of summaries) expect(text.step(summary)).toBe(stepText(summary));
    expect(text.step('Move "Old" to Trash')).toBe('Move "Old" to Trash');
  });

  it("says why a suggestion can't apply, why it was skipped, and what Undo kept, as agents read it", () => {
    const text = agentText();
    for (const issue of issues) expect(text.issue(issue)).toBe(issueText(issue));
    for (const note of kept) expect(text.kept(note)).toBe(keptText(note));
    const reasons: SkipReason[] = [
      { kind: "notChosen" }, { kind: "alreadyDone" }, { kind: "skipped" }, { kind: "declined" },
      { kind: "issues", issues: issues.slice(0, 1) }, { kind: "issues", issues }, ...failures.map((failure): SkipReason => ({ kind: "saveFailed", failure })),
    ];
    for (const why of reasons) expect(text.skipReason({ text: "", reason: skipReasonText(why), why })).toBe(skipReasonText(why));
    expect(text.skipReason({ text: "", reason: "Skipped" })).toBe("Skipped");
  });

  it("maps every review error code to its message, and anything else to the fallback", () => {
    const text = agentText();
    const errors = [
      new AgentChangeError("already-reviewed", "These suggestions were already reviewed."),
      new AgentChangeError("item-gone", "This item is no longer in your library."),
      new AgentChangeError("change-not-found", "No change has the ID e1. Call check_changes for recent change IDs.", "e1"),
      new AgentChangeError("files-not-saved", `Couldn't save ${failures.map((entry) => `${entry.name}: ${fileFailureText(entry)}`).join("; ")}`, undefined, failures),
    ];
    for (const error of errors) expect(text.error(error, "Fallback")).toBe(error.message);
    expect(text.error(new Error("IndexedDB is closed"), "Fallback")).toBe("Fallback");
    expect(text.error("nope", "Fallback")).toBe("Fallback");
  });

  it("titles review groups", () => {
    const text = agentText();
    const titles: Array<[ReviewGroupTitle, string]> = [
      [{ kind: "collection", to: "Jobs", isNew: false }, "Move to “Jobs”"],
      [{ kind: "collection", to: "Jobs", isNew: true }, "Move to “Jobs” (new collection)"],
      [{ kind: "unsorted" }, "Take out of their collection"],
      [{ kind: "tag", op: "add", tag: "Dark UI" }, "Add tag “Dark UI”"],
      [{ kind: "tag", op: "remove", tag: "old" }, "Remove tag “old”"],
      [{ kind: "note" }, "Add notes"],
      [{ kind: "trash" }, "Move to Trash"],
      [{ kind: "rename", from: "Misc", to: "Inbox" }, "Rename “Misc” to “Inbox”"],
      [{ kind: "create" }, "Save new items"],
    ];
    for (const [title, words] of titles) expect(text.groupTitle(title)).toBe(words);
    expect(text.groupTitles([{ kind: "rename", from: "a", to: "b" }, { kind: "rename", from: "c", to: "d" }])).toBe("Rename “a” to “b”; Rename “c” to “d”");
  });

  it("summarizes applied changes, in the singular for one item", () => {
    const text = agentText();
    const lines: Array<[DigestLine, string]> = [
      [{ kind: "moved", count: 1, to: "Jobs" }, "Moved 1 item to “Jobs”"],
      [{ kind: "moved", count: 3, to: null }, "Moved 3 items to “a collection”"],
      [{ kind: "unsorted", count: 2 }, "Moved 2 items to Unsorted"],
      [{ kind: "tagged", count: 2, tags: { names: ["interviews", "career"], more: 0 } }, "Tagged 2 items: “interviews”, “career”"],
      [{ kind: "tagged", count: 1, tags: { names: ["a", null, "c"], more: 2 } }, "Tagged 1 item: “a”, “tag”, “c” and 2 more"],
      [{ kind: "untagged", count: 1, tags: { names: ["old"], more: 0 } }, "Removed “old” from 1 item"],
      [{ kind: "notes", count: 4 }, "Added notes to 4 items"],
      [{ kind: "saved", count: 1 }, "Saved 1 new item"],
      [{ kind: "saved", count: 2 }, "Saved 2 new items"],
      [{ kind: "trashed", count: 1 }, "Moved 1 item to Trash"],
      [{ kind: "renamed", from: "Misc", to: "Inbox" }, "Renamed “Misc” to “Inbox”"],
    ];
    for (const [line, words] of lines) expect(text.digestLine(line)).toBe(words);
    const changes: Array<[ItemChange, string]> = [
      [{ kind: "saved" }, "Saved"], [{ kind: "trashed" }, "Moved to Trash"], [{ kind: "restored" }, "Restored"],
      [{ kind: "moved", to: "Jobs" }, "→ Jobs"], [{ kind: "moved", to: null }, "→ a collection"], [{ kind: "unsorted" }, "→ Unsorted"],
      [{ kind: "tagAdded", tag: "career" }, "+ career"], [{ kind: "tagAdded", tag: null }, "+ tag"],
      [{ kind: "tagRemoved", tag: "old" }, "− old"], [{ kind: "tagRemoved", tag: null }, "− tag"], [{ kind: "note" }, "Note"],
    ];
    for (const [change, words] of changes) expect(text.itemChange(change)).toBe(words);
  });

  it("says where each agent's setup goes and what to do after", () => {
    const text = agentText();
    expect(SETUP_AGENTS.map((agent) => text.setup(agent))).toEqual([
      { where: "Run this in a terminal:", then: "Then start a new Claude Code session and ask it to search Keepall." },
      { where: "Run this in a terminal:", then: "Then start Codex again and ask it to search Keepall." },
      { where: "Add this to opencode.json, in your project or in ~/.config/opencode:", then: "Then restart OpenCode and ask it to search Keepall." },
      { where: "In Claude Desktop, open Settings, Developer, Edit Config, and add this to claude_desktop_config.json:", then: "Then quit and reopen Claude Desktop. This needs Node.js 22 or newer." },
      { where: "Run this as a stdio MCP server in your agent's settings:", then: "Any agent that supports MCP servers over stdio works." },
    ]);
  });
});
