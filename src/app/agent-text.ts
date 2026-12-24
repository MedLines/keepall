import { useMemo } from "react";
import { AgentChangeError, type FileSaveFailure, type ItemList, type Organized, type QuotedTitle, type SaveTarget, type StepIssue, type StepSummary } from "@/domain/agent-changes";
import type { DigestLine, ItemChange, NameList, ReviewGroupTitle } from "@/domain/agent-review";
import { SETUP_PATHS, type SetupAgent } from "@/domain/agent-setup";
import type { KeptNote, SkippedStep } from "@/persistence/agent-changes";
import { useTranslations, type Translations } from "@/i18n/use-translations";

type Steps = Translations<"AgentSteps">;
type Digest = Translations<"AgentDigest">;
type Errors = Translations<"AgentChangeErrors">;
type Common = Translations<"Common">;

function title(t: Steps, value: QuotedTitle) {
  return value ?? t("untitled");
}

function quotedList(t: Steps, names: readonly string[]) {
  return names.map((name) => t("quoted", { text: name })).join(t("listSeparator"));
}

function itemList(t: Steps, { titles, more }: ItemList) {
  const [first, second] = titles.map((value) => title(t, value));
  if (more) return t("itemsMore", { first, more });
  if (titles.length === 2) return t("itemsTwo", { first, second });
  return titles.length ? t("itemsOne", { first }) : t("itemsNone");
}

/** What a save names, as the save messages' `kind`, `title` and `count`. */
function saveTarget(t: Steps, target: SaveTarget) {
  switch (target.kind) {
    case "link": return { kind: "link", title: target.title, count: 0 };
    case "note": return { kind: "note", title: title(t, target.title), count: 0 };
    case "file": return { kind: "file", title: target.name, count: 0 };
    case "files": return { kind: "files", title: "", count: target.count };
  }
}

function save(t: Steps, target: SaveTarget, { collection, tags }: Organized) {
  const values = saveTarget(t, target);
  if (collection && tags.length) return t(collection.isNew ? "saveToNewTagged" : "saveToTagged", { ...values, collection: collection.name, tags: quotedList(t, tags) });
  if (collection) return t(collection.isNew ? "saveToNew" : "saveTo", { ...values, collection: collection.name });
  if (tags.length) return t("saveTagged", { ...values, tags: quotedList(t, tags) });
  return t("save", values);
}

function alreadySaved(t: Steps, { title: name, organized: { collection, tags }, note }: Extract<StepSummary, { kind: "alreadySaved" }>) {
  return t("alreadySaved", {
    title: name,
    where: collection ? (collection.isNew ? "new" : "existing") : "none",
    collection: collection?.name ?? "",
    tagged: tags.length ? "yes" : "no",
    tags: quotedList(t, tags),
    note: note ? "yes" : "no",
  });
}

function step(t: Steps, summary: StepSummary): string {
  switch (summary.kind) {
    case "move": {
      const items = itemList(t, summary.items);
      if (summary.to === null) return t("moveUnsorted", { items });
      return t(summary.isNew ? "moveNew" : "move", { items, collection: summary.to });
    }
    case "tag": {
      const items = itemList(t, summary.items);
      const add = quotedList(t, summary.add);
      const remove = quotedList(t, summary.remove);
      if (add && remove) return t("tagsAddRemove", { items, add, remove });
      if (add) return t("tagsAdd", { items, add });
      if (remove) return t("tagsRemove", { items, remove });
      return t("tagsNone", { items });
    }
    case "noteMissing": return t("noteMissing", { itemId: summary.itemId });
    case "note": return t(summary.replace ? "noteReplace" : "noteAdd", { title: title(t, summary.title), text: summary.text });
    case "rename": return t("rename", { from: summary.from, to: summary.to });
    case "save": return save(t, summary.target, summary.organized);
    case "alreadySaved": return alreadySaved(t, summary);
    case "trash": return t("trash", { items: itemList(t, summary.items) });
    case "saveNamed": return t("saveNamed", { names: summary.names });
  }
}

function names(t: Digest, common: Common, { names: values, more }: NameList) {
  const shown = values.map((name) => common("quoted", { text: name ?? t("unknownTag") })).join(t("listSeparator"));
  return more ? t("namesAndMore", { names: shown, more }) : shown;
}

function fileReason(t: Errors, failure: FileSaveFailure): string {
  if (failure.inTrash) return t("fileStillInTrash", { reason: fileReason(t, { ...failure, inTrash: undefined }) });
  if (failure.code === "not-waiting") return t("fileNotWaiting");
  if (failure.code === "unknown") return t("fileUnknown");
  // A save error from Add files' create functions, as they word it.
  return failure.reason;
}

/**
 * Puts what agents changed or suggested into the interface language. Domain and persistence describe it as data
 * (their US English is for agents); entries saved before that data existed carry only the English, shown as is.
 */
export function useAgentText() {
  const steps = useTranslations("AgentSteps");
  const issues = useTranslations("AgentIssues");
  const skips = useTranslations("AgentSkipReasons");
  const undo = useTranslations("AgentUndoNotes");
  const groups = useTranslations("AgentReviewGroups");
  const digest = useTranslations("AgentDigest");
  const setup = useTranslations("AgentSetup");
  const errors = useTranslations("AgentChangeErrors");
  const common = useTranslations("Common");

  return useMemo(() => {
    const issue = (value: StepIssue): string => {
      switch (value.kind) {
        case "missing": return issues("missing", { itemId: value.itemId });
        case "changed": return issues("changed", { title: value.title });
        case "noCollection": return issues("noCollection", { name: value.name });
        case "collectionExists": return issues("collectionExists", { name: value.name });
        case "notWebAddress": return issues("notWebAddress");
      }
    };
    const groupTitle = (value: ReviewGroupTitle): string => {
      switch (value.kind) {
        case "collection": return groups(value.isNew ? "collectionNew" : "collection", { name: value.to });
        case "unsorted": return groups("unsorted");
        case "tag": return groups(value.op === "add" ? "tagAdd" : "tagRemove", { tag: value.tag });
        case "note": return groups("note");
        case "trash": return groups("trash");
        case "rename": return groups("rename", { from: value.from, to: value.to });
        case "create": return groups("create");
      }
    };
    return {
      /** A suggested change. */
      step: (summary: StepSummary | string) => (typeof summary === "string" ? summary : step(steps, summary)),
      issue,
      /** Why a suggestion was skipped. */
      skipReason: ({ why, reason }: SkippedStep): string => {
        if (!why) return reason;
        switch (why.kind) {
          case "notChosen": return skips("notChosen");
          case "alreadyDone": return skips("alreadyDone");
          case "skipped": return skips("skipped");
          case "declined": return skips("declined");
          case "issues": return why.issues.map(issue).join(skips("issueSeparator"));
          case "saveFailed": return fileReason(errors, why.failure);
        }
      },
      /** What Undo left as it is. */
      kept: (note: KeptNote): string => {
        if (typeof note === "string") return note;
        switch (note.kind) {
          case "itemEdited": return undo("itemEdited", { title: title(steps, note.title) });
          case "collectionInUse": return undo("collectionInUse", { name: note.name });
          case "collectionRenamed": return undo("collectionRenamed", { name: note.name });
          case "nameTaken": return undo("nameTaken", { name: note.name, previous: note.previous });
          case "tagInUse": return undo("tagInUse", { name: note.name });
          case "collectionGone": return undo("collectionGone", { title: title(steps, note.title) });
          case "tagsGone": return undo("tagsGone", { title: title(steps, note.title), count: note.count });
          case "picturesGone": return undo("picturesGone", { title: title(steps, note.title), count: note.count });
        }
      },
      groupTitle,
      /** Group titles in one sentence, such as the renames a review also suggested. */
      groupTitles: (values: readonly ReviewGroupTitle[]) => values.map(groupTitle).join(groups("separator")),
      digestLine: (line: DigestLine): string => {
        switch (line.kind) {
          case "moved": return line.to === null ? digest("movedUnknown", { count: line.count }) : digest("moved", { count: line.count, collection: line.to });
          case "unsorted": return digest("unsorted", { count: line.count });
          case "tagged": return digest("tagged", { count: line.count, tags: names(digest, common, line.tags) });
          case "untagged": return digest("untagged", { count: line.count, tags: names(digest, common, line.tags) });
          case "notes": return digest("notes", { count: line.count });
          case "saved": return digest("saved", { count: line.count });
          case "trashed": return digest("trashed", { count: line.count });
          case "renamed": return digest("renamed", { from: line.from, to: line.to });
        }
      },
      itemChange: (change: ItemChange): string => {
        switch (change.kind) {
          case "saved": return digest("item.saved");
          case "trashed": return digest("item.trashed");
          case "restored": return digest("item.restored");
          case "moved": return change.to === null ? digest("item.movedUnknown") : digest("item.moved", { collection: change.to });
          case "unsorted": return digest("item.unsorted");
          case "tagAdded": return digest("item.tagAdded", { tag: change.tag ?? digest("unknownTag") });
          case "tagRemoved": return digest("item.tagRemoved", { tag: change.tag ?? digest("unknownTag") });
          case "note": return digest("item.note");
        }
      },
      /** Where to paste an agent's setup, and what to do after. */
      setup: (agent: SetupAgent) => {
        switch (agent) {
          case "opencode": return { where: setup("opencode.where", { file: SETUP_PATHS.opencodeConfig, folder: SETUP_PATHS.opencodeFolder }), then: setup("opencode.then") };
          case "claude-desktop": return { where: setup("claude-desktop.where", { file: SETUP_PATHS.claudeDesktopConfig }), then: setup("claude-desktop.then") };
          default: return { where: setup(`${agent}.where`), then: setup(`${agent}.then`) };
        }
      },
      /** A failed review or undo, in words; anything that isn't an AgentChangeError reads as `fallback`. */
      error: (caught: unknown, fallback: string): string => {
        if (!(caught instanceof AgentChangeError)) return fallback;
        switch (caught.code) {
          case "files-not-saved":
            return errors("files-not-saved", { files: caught.failures.map((failure) => errors("fileFailure", { name: failure.name, reason: fileReason(errors, failure) })).join(errors("failureSeparator")) });
          case "change-not-found": return errors("change-not-found", { changeId: caught.changeId ?? "" });
          default: return errors(caught.code);
        }
      },
    };
  }, [steps, issues, skips, undo, groups, digest, setup, errors, common]);
}

export type AgentText = ReturnType<typeof useAgentText>;
