import { describe, expect, it } from "vitest";
import { planChanges, type LibraryState } from "./agent-changes";
import { agentDisplayName, decisionRequests, digestChanges, effectsByItem, groupEffects, reviewSummary, reviewedItems, shownItem, suggestedDecision } from "./agent-review";
import type { Item } from "./item";

const image = (id: string, extra: Partial<Item> = {}) =>
  ({ id, type: "image", title: "", assetIds: [`${id}-asset`], sourceUrl: "https://www.pinterest.com/pin/1", caption: "", tagIds: [], collectionIds: [], createdAt: 1, updatedAt: 1, ...extra }) as unknown as Item;
const state = (): LibraryState => ({ items: [image("a"), image("b"), image("c", { tagIds: ["dark"] })], collections: [], tags: [{ id: "dark", name: "Dark UI", createdAt: 1 }] });
let counter = 0;
const plan = (inputs: Parameters<typeof planChanges>[1], excluded?: Set<string>) => planChanges(state(), inputs, { now: 10, newId: () => `id-${(counter += 1)}`, excluded });

describe("agentDisplayName", () => {
  it("turns client names into product names", () => {
    expect(agentDisplayName("claude-code")).toBe("Claude Code");
    expect(agentDisplayName("my-local_agent")).toBe("My Local Agent");
    expect(agentDisplayName("Zed Assistant")).toBe("Zed Assistant");
  });
});

describe("shownItem", () => {
  it("tells a file that still waits from the item another tab saved from it", () => {
    const names = { collections: new Map<string, string>(), tags: new Map<string, string>() };
    expect(shownItem(image("a", { assetIds: ["pending:file"] } as Partial<Item>), names)).not.toBe(shownItem(image("a"), names));
    expect(shownItem(image("a", { title: "Renamed" }), names)).toBe(shownItem(image("a"), names));
  });
});

describe("effects", () => {
  it("lists one effect per item, and a tag suggested twice applies and shows once", () => {
    const result = plan([
      { id: "r1", request: { kind: "tag", itemIds: ["a", "b", "c"], add: ["dark ui"], remove: [] } },
      { id: "r2", request: { kind: "tag", itemIds: ["a", "b"], add: ["dark ui", "cards"], remove: [] } },
    ]);
    expect(result.steps[0].effects.map((effect) => effect.key)).toEqual(["a#tag:add:dark ui", "b#tag:add:dark ui"]);
    expect(result.steps[1].effects.map((effect) => effect.key)).toEqual(["a#tag:add:cards", "b#tag:add:cards"]);
    const groups = groupEffects(result.steps.map((step, index) => ({ ...step, reason: index ? "They show card layouts" : undefined })));
    expect(groups.map((group) => [group.title, group.itemIds])).toEqual([
      [{ kind: "tag", op: "add", tag: "Dark UI" }, ["a", "b"]],
      [{ kind: "tag", op: "add", tag: "cards" }, ["a", "b"]],
    ]);
    expect(groups[1].reasons).toEqual(["They show card layouts"]);
    expect(effectsByItem(groups).get("a")?.map((effect) => effect.kind === "tag" ? `${effect.op} ${effect.tag}` : effect.kind)).toEqual(["add Dark UI", "add cards"]);
    expect(reviewSummary(groups)).toMatchObject({ items: 2, effects: 4, tags: 2 });
  });

  it("leaves out exactly what the reviewer unticked", () => {
    const result = plan([
      { id: "r1", request: { kind: "move", itemIds: ["a", "b"], collection: "Moodboard" } },
      { id: "r2", request: { kind: "tag", itemIds: ["a", "b"], add: ["cards"], remove: [] } },
      { id: "r3", request: { kind: "save_note", text: "Summary", tags: [] } },
      { id: "r4", request: { kind: "trash", itemIds: ["c"] } },
    ], new Set(["b#collection", "a#tag:add:cards", "create:r3", "c#trash"]));
    const touched = (id: string) => result.records.find((record) => record.id === id)?.after as Item | undefined;
    expect(touched("a")?.collectionIds).toHaveLength(1);
    expect(touched("a")?.tagIds).toEqual([]);
    expect(touched("b")?.collectionIds).toEqual([]);
    expect(touched("b")?.tagIds).toHaveLength(1);
    expect(touched("c")).toBeUndefined();
    expect(result.steps.map((step) => step.status)).toEqual(["planned", "planned", "excluded", "excluded"]);
    expect(result.created.items).toEqual([]);
  });

  it("flags trash and replaced notes for a second look", () => {
    const result = plan([
      { id: "r1", request: { kind: "note", itemId: "a", text: "New text", replace: true } },
      { id: "r2", request: { kind: "trash", itemIds: ["b"] } },
    ]);
    expect(groupEffects(result.steps).map((group) => [group.kind, group.caution])).toEqual([["note", false], ["trash", true]]);
  });
});

describe("item decisions", () => {
  const names = { collections: new Map([["c1", "Old"]]), tags: new Map([["dark", "Dark UI"], ["t2", "keep"]]) };
  const item = image("x", { collectionIds: ["c1"], tagIds: ["t2"] });

  it("starts from the agent's suggestion", () => {
    const effects = [
      { kind: "collection", key: "k1", itemId: "x", to: "Moodboard", isNew: true },
      { kind: "tag", key: "k2", itemId: "x", tag: "cards", op: "add" },
      { kind: "tag", key: "k3", itemId: "x", tag: "keep", op: "remove" },
      { kind: "note", key: "k4", itemId: "x", before: "", after: "Agent note" },
    ] as const;
    expect(suggestedDecision(item, effects, names)).toEqual({ collection: "Moodboard", tags: ["cards"], note: "Agent note", trash: false });
  });

  it("turns the reviewer's decision into requests the planner applies", () => {
    const requests = decisionRequests(item, { collection: null, tags: ["keep", "cards"], note: null, trash: true }, names.tags);
    expect(requests).toEqual([
      { kind: "move", itemIds: ["x"], collection: null },
      { kind: "tag", itemIds: ["x"], add: ["cards"], remove: [] },
      { kind: "trash", itemIds: ["x"] },
    ]);
    const unchanged = decisionRequests(item, { collection: "Old", tags: ["KEEP"], note: null, trash: false }, names.tags);
    expect(planChanges({ items: [item], collections: [{ id: "c1", name: "Old", createdAt: 1, pinnedItemIds: [] }], tags: [{ id: "t2", name: "keep", createdAt: 1 }] },
      unchanged.map((request, index) => ({ id: `d${index}`, request })), { now: 5, newId: () => "n" }).records).toEqual([]);
  });
});

describe("digestChanges", () => {
  it("describes what happened to the items, not the request text, and merges a session", () => {
    const before = image("p1", { tagIds: [] });
    const first = planChanges({ items: [before, image("p2")], collections: [], tags: [] }, [
      { id: "r1", request: { kind: "tag", itemIds: ["p1", "p2"], add: ["interviews", "career"], remove: [] } },
    ], { now: 5, newId: () => `t${(counter += 1)}` });
    const tagged = first.records.find((record) => record.id === "p1")!.after as Item;
    const second = planChanges({ items: [tagged], collections: [], tags: first.records.filter((record) => record.table === "tags").map((record) => record.after as never) }, [
      { id: "r2", request: { kind: "move", itemIds: ["p1"], collection: "Jobs" } },
    ], { now: 6, newId: () => `c${(counter += 1)}` });
    const digest = digestChanges([first.records, second.records], { tags: new Map(), collections: new Map() });
    expect(digest.summary).toEqual([{ kind: "moved", count: 1, to: "Jobs" }, { kind: "tagged", count: 2, tags: { names: ["interviews", "career"], more: 0 } }]);
    expect(digest.items.find((entry) => entry.item.id === "p1")?.changes).toEqual([
      { kind: "moved", to: "Jobs" }, { kind: "tagAdded", tag: "interviews" }, { kind: "tagAdded", tag: "career" },
    ]);
  });

  it("lists three tag names and counts the rest, and keeps renames last", () => {
    const tags = ["a", "b", "c", "d", "e"].map((name) => ({ id: name, name, createdAt: 1 }));
    const after = image("p1", { tagIds: tags.map((tag) => tag.id), collectionIds: [] });
    const digest = digestChanges([[
      { table: "collections", id: "c1", before: { id: "c1", name: "Misc", createdAt: 1, pinnedItemIds: [] }, after: { id: "c1", name: "Inbox", createdAt: 1, pinnedItemIds: [] } },
      { table: "items", id: "p1", before: image("p1", { collectionIds: ["c1"] }), after },
    ]], { tags: new Map(tags.map((tag) => [tag.id, tag.name])), collections: new Map() });
    expect(digest.summary).toEqual([
      { kind: "unsorted", count: 1 },
      { kind: "tagged", count: 1, tags: { names: ["a", "b", "c"], more: 2 } },
      { kind: "renamed", from: "Misc", to: "Inbox" },
    ]);
  });
});

describe("reviewedItems", () => {
  const names = { tags: new Map<string, string>(), collections: new Map<string, string>() };
  const first = image("p1");
  const second = image("p2");
  const entries = () => [
    { records: [{ table: "items" as const, id: "p1", before: first, after: { ...first, collectionIds: ["c1"] } }] },
    { records: [{ table: "items" as const, id: "p2", before: second, after: { ...second, deletedAt: 9 } }, { table: "items" as const, id: "n1", before: null, after: image("n1") }] },
  ];

  it("lists the items of every entry in the review, one at a time and at once", () => {
    const items = reviewedItems(entries(), names);
    expect(items.map((entry) => [entry.item.id, entry.state, entry.changes[0].kind])).toEqual([
      ["p1", "applied", "moved"], ["p2", "applied", "trashed"], ["n1", "applied", "saved"],
    ]);
    expect(items.find((entry) => entry.item.id === "n1")?.before).toBeNull();
  });

  it("marks undone items, and items Undo kept because they changed again", () => {
    const [one, two] = entries();
    const items = reviewedItems([
      { ...one, undoneAt: 20, undoKeptNotes: [{ kind: "itemEdited", title: "p1", itemId: "p1" }] },
      { ...two, undoneAt: 20 },
    ], names);
    expect(items.map((entry) => entry.state)).toEqual(["kept", "undone", "undone"]);
  });

  it("keeps items applied when only another entry was undone", () => {
    const [one, two] = entries();
    expect(reviewedItems([{ ...one, undoneAt: 20 }, two], names).map((entry) => entry.state)).toEqual(["undone", "applied", "applied"]);
  });
});
