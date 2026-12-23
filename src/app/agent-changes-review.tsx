"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/primitives/button";
import { ScrollPanel } from "@/components/ui/primitives/scroll-panel";
import { Tooltip } from "@/components/ui/primitives/tooltip";
import { AgentChangeError, itemNoteFormat, type StepEffect } from "@/domain/agent-changes";
import { adjustedDecision, agentDisplayName, effectsByItem, groupEffects, shownItem, suggestedDecision, type ItemDecision, type ReviewGroupTitle } from "@/domain/agent-review";
import { nameIndex } from "@/domain/agent-tools";
import type { Collection } from "@/domain/collection";
import { itemListTitle, type Item } from "@/domain/item";
import type { Tag } from "@/domain/tag";
import {
  AGENT_CHANGES_CHANNEL, applyAgentItemDecision, applyAgentProposal, filesNotSaved, listOpenProposals, previewAgentProposal, rejectAgentProposal, reopenAgentItem,
} from "@/persistence/agent-changes";
import { CaptureOrgPanel } from "./capture-org-panel";
import { captureStyles } from "./capture-styles";
import { OrganizationMenu } from "./item-context-menu";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { PendingFileContent, pendingFileIds } from "./pending-file-preview";
import { holdReviewFiles, registerVideoPosterMaker } from "@/persistence/agent-files";
import { prepareLocalVideo } from "./prepare-local-video";
import { LibraryQuickPreview } from "./library-quick-preview";
import { NoteCompareButton } from "./note-diff-view";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, UndoIcon } from "@/components/ui/primitives/icons";
import { useTranslations, type Translations } from "@/i18n/use-translations";
import { srOnly } from "@/i18n/rich-tags";
import { useAgentText } from "./agent-text";
import { trackEvent } from "./product-analytics";


// Videos saved from a review get a poster frame, as Add files gives them.
registerVideoPosterMaker(prepareLocalVideo);
type Props = {
  collections: Collection[];
  tags: Tag[];
  onClose: () => void;
  onOpenItem: (item: Item, animate?: boolean) => void;
  returnFocus: () => HTMLElement | null;
  /** Start at this item, for reviewing from a tile on the overview page. */
  startItemId?: string;
  /** Start with this proposal while it's open. Without it, the oldest open one. */
  proposalId?: string;
};

type Loaded = {
  proposalId: string;
  agentName: string;
  /** The requests shown here. Only these apply. */
  requests: string[];
  queue: string[];
  items: Record<string, Item>;
  effects: Map<string, StepEffect[]>;
  reasons: Map<string, string[]>;
  /** Collection and tag names by ID, including ones the suggestions would create. */
  names: { collections: Map<string, string>; tags: Map<string, string> };
  /** Items the suggestions would save. They aren't in the library until applied. */
  created: ReadonlySet<string>;
  /** Suggestions that aren't about one item, like renaming a collection. */
  other: ReviewGroupTitle[];
};

/** A decision Undo can take back, in the proposal it was made in: another agent's may be on screen by then. */
type HistoryEntry = { proposalId: string; itemId: string; changeId?: string; draft?: Draft };

/** The reviewer's version of one suggestion, and the suggestion they changed. The suggestion can be another by now. */
type Draft = { suggested: ItemDecision; decision: ItemDecision };

/** Reads one open proposal: `preferred`, or the oldest once that one is closed. */
async function load(preferred: string | undefined): Promise<Loaded | null> {
  const open = await listOpenProposals();
  const proposal = open.find((entry) => entry.id === preferred) ?? open[0];
  if (!proposal) return null;
  const preview = await previewAgentProposal(proposal.id);
  if (!preview) return null;
  const groups = groupEffects(preview.steps);
  const effects = effectsByItem(groups);
  const reasons = new Map<string, string[]>();
  for (const step of preview.steps) {
    if (!step.reason) continue;
    for (const effect of step.effects) {
      if ("itemId" in effect) reasons.set(effect.itemId, [...new Set([...(reasons.get(effect.itemId) ?? []), step.reason])]);
    }
  }
  const queue = [...effects.keys()];
  const created = new Set(queue.filter((itemId) => effects.get(itemId)!.some((effect) => effect.kind === "create")));
  return {
    proposalId: proposal.id,
    agentName: agentDisplayName(proposal.agentName),
    requests: preview.steps.map((step) => step.id),
    queue,
    items: preview.items,
    effects,
    reasons,
    names: { collections: new Map(Object.entries(preview.names.collections)), tags: new Map(Object.entries(preview.names.tags)) },
    created,
    other: groups.filter((group) => group.kind === "rename").map((group) => group.title),
  };
}

/** The proposal as it is now, in the order the reviewer started with; new suggestions join the end. */
function keepOrder(current: Loaded | null | undefined, next: Loaded): Loaded {
  if (current?.proposalId !== next.proposalId) return next;
  return { ...next, queue: [...current.queue, ...next.queue.filter((id) => !current.queue.includes(id))] };
}

type CardsProps = { agentName: string; effects: readonly StepEffect[]; reasons: readonly string[]; decision: ItemDecision; busy: boolean; update(change: Partial<ItemDecision>): void };

/** One suggested change as a short label: "→ Portfolio", "+ design", "Trash". */
function effectLabel(t: Translations<"Review">, effect: StepEffect): string {
  switch (effect.kind) {
    case "collection": return effect.to ? t("effects.collection", { name: effect.to }) : t("effects.unsorted");
    case "tag": return t(effect.op === "add" ? "effects.tagAdd" : "effects.tagRemove", { tag: effect.tag });
    case "note": return t("effects.note");
    case "trash": return t("effects.trash");
    case "rename": return t("effects.rename", { from: effect.from, to: effect.to });
    case "create": return t("effects.create");
  }
}

export function SuggestionSummary({ agentName, effects, reasons }: Pick<CardsProps, "agentName" | "effects" | "reasons">) {
  const t = useTranslations("Review");
  const common = useTranslations("Common");
  return (
    <section className={captureStyles["org-section"]} aria-label={t("suggestedLabel", { agent: agentName })}>
      <p className="text-xs font-medium text-text-secondary">{t("suggestedBy", { agent: agentName })}</p>
      <p className="text-sm text-text-primary">{effects.map((effect) => effectLabel(t, effect)).join(" · ")}</p>
      {reasons.map((reason) => <p key={reason} className="text-xs leading-5 text-text-secondary">{common("quoted", { text: reason })}</p>)}
    </section>
  );
}

export function NoteSuggestion({ item, effect, decision, busy, update }: { item: Item; effect: Extract<StepEffect, { kind: "note" }> } & Pick<CardsProps, "decision" | "busy" | "update">) {
  const before = effect.before.trim();
  const appends = !before || effect.after.startsWith(before);
  const included = decision.note !== null;
  const include = (next: boolean) => update({ note: next ? effect.after : null });
  const t = useTranslations("Review");
  const agentText = useTranslations("AgentReview");
  return (
    <section className={captureStyles["org-section"]} aria-label={t("suggestedNote")}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-text-secondary">{appends ? t("addToNote") : t("replaceNote")}</p>
        <div className="flex flex-wrap justify-end gap-2">
          <NoteCompareButton size="md" title={itemListTitle(item) || agentText("untitled")} before={effect.before} after={effect.after} format={itemNoteFormat(item)} busy={busy}
            included={included} onIncludedChange={include} />
          <Button disabled={busy} onClick={() => include(!included)}>{included ? t("leaveOut") : t("addNote")}</Button>
        </div>
      </div>
      <p className={`whitespace-pre-wrap text-sm leading-6 ${included ? "text-text-primary" : "text-text-secondary line-through"}`}>{appends ? effect.after.slice(before.length).trim() : effect.after}</p>
    </section>
  );
}

export function TrashSuggestion({ agentName, decision, busy, update }: Pick<CardsProps, "agentName" | "decision" | "busy" | "update">) {
  const t = useTranslations("Review");
  return (
    <section className={captureStyles["org-section"]} aria-label={t("suggestedTrash")}>
      <div className="flex items-center justify-between gap-3">
        <p className={`text-sm ${decision.trash ? "text-text-danger" : "text-text-secondary"}`}>{decision.trash ? t("agentSuggestsTrash", { agent: agentName }) : t("keepingItem")}</p>
        <Button variant={decision.trash ? "secondary" : "danger-ghost"} disabled={busy} onClick={() => update({ trash: !decision.trash })}>{decision.trash ? t("keepItem") : t("moveToTrash")}</Button>
      </div>
    </section>
  );
}

/** A new item the agent wants to save. It isn't in the library yet; "Don't save" leaves it out. */
export function NewItemSuggestion({ agentName, decision, busy, update }: Pick<CardsProps, "agentName" | "decision" | "busy" | "update">) {
  const t = useTranslations("Review");
  return (
    <section className={captureStyles["org-section"]} aria-label={t("newItem")}>
      <div className="flex items-center justify-between gap-3">
        <p className={`text-sm ${decision.trash ? "text-text-secondary line-through" : "text-text-primary"}`}>{decision.trash ? t("wontBeSaved") : t("newFrom", { agent: agentName })}</p>
        <Button variant={decision.trash ? "secondary" : "danger-ghost"} disabled={busy} onClick={() => update({ trash: !decision.trash })}>{decision.trash ? t("saveIt") : t("dontSave")}</Button>
      </div>
    </section>
  );
}

export function ReviewFooter({ busy, canBack, canNext, onBack, onNext, primary, canUndo, onUndo, notice, error }: {
  busy: boolean; canBack: boolean; canNext: boolean; onBack(): void; onNext(): void; primary: { label: string; icon: "check" | "back"; onClick(): void } | null;
  canUndo: boolean; onUndo(): void; notice: string; error: string | null;
}) {
  const t = useTranslations("Review");
  return (
    <div aria-busy={busy}>
      <div data-toolbar-row className="library-review-controls">
        <div className="library-review-navigation" role="group" aria-label={t("navigation")}>
          <Button aria-label={t("previousItem")} disabled={busy || !canBack} onClick={onBack}><ArrowLeftIcon />{t("back")}</Button>
          <Tooltip content={t("nextLeaving")} describe={false}><Button aria-label={t("nextItem")} disabled={busy || !canNext} onClick={onNext}>{t("next")}<ArrowRightIcon /></Button></Tooltip>
        </div>
        <div className="library-review-confirm">
          {primary ? (
            <Button variant="primary" disabled={busy} onClick={primary.onClick}>
              {primary.icon === "check" ? <CheckIcon strokeWidth={3} /> : <ArrowLeftIcon />}{primary.label}
            </Button>
          ) : null}
        </div>
        <div className="library-review-actions" role="group" aria-label={t("itemActions")}>
          <Tooltip content={t("undoLast")} disabled={!canUndo}><Button disabled={busy || !canUndo} onClick={onUndo}><UndoIcon />{t("undo")}</Button></Tooltip>
        </div>
      </div>
      <p role="status" aria-live="polite" className="sr-only">{notice}</p>
      {error ? <p role="alert" className="mt-2 text-sm text-text-danger">{error}</p> : null}
    </div>
  );
}

function EndOfReview({ loaded, total, remaining, busy, onApplyRest, onDeclineRest }: { loaded: Loaded | null | undefined; total: number; remaining: number; busy: boolean; onApplyRest(): void; onDeclineRest(): void }) {
  const t = useTranslations("Review");
  const text = useAgentText();
  let heading = t("complete");
  if (loaded === undefined) heading = t("loading");
  else if (!loaded || !total) heading = t("nothing");
  else if (remaining) heading = t("end");
  const open = !!loaded && (remaining > 0 || loaded.other.length > 0);
  return (
    <div className="max-w-prose space-y-3 text-sm text-text-secondary">
      <h2 className="text-lg font-semibold text-text-primary">{heading}</h2>
      {loaded && remaining ? <p>{t("remainingLeft", { count: remaining })}</p> : null}
      {loaded?.other.length ? <p>{t("alsoSuggested", { agent: loaded.agentName, list: text.groupTitles(loaded.other) })}</p> : null}
      {open ? (
        <div className="flex flex-wrap gap-2 pt-1">
          <Button variant="primary" disabled={busy} onClick={onApplyRest}>{t("applyRest")}</Button>
          <Button disabled={busy} onClick={onDeclineRest}>{t("declineRest")}</Button>
        </div>
      ) : null}
      <p>{t("undoInSettings")}</p>
    </div>
  );
}

/**
 * Unsorted review's twin for an agent's suggestions: one item at a time, the same organize panel pre-filled with
 * what the agent suggested, and Apply changes to keep it (as adjusted) and move on.
 */
export function AgentChangesReview({ collections, tags, onClose, onOpenItem, returnFocus, startItemId, proposalId }: Props) {
  const t = useTranslations("Review");
  const text = useAgentText();
  const [loaded, setLoaded] = useState<Loaded | null | undefined>(undefined);
  // Until the reviewer moves, the position follows the item they opened the review on.
  const [chosenIndex, setIndex] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft | undefined>>({});
  const [decided, setDecided] = useState<ReadonlySet<string>>(new Set());
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [collectionInput, setCollectionInput] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Says that the item on screen isn't the one the reviewer decided about. It shows on the item, where the position is.
  const [changed, setChanged] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const inFlight = useRef(false);

  // The proposal on screen, and the newest read of it: an older one that finishes late is dropped.
  const shown = useRef<string | undefined>(undefined);
  const reads = useRef(0);

  const show = useCallback((next: Loaded) => {
    const before = shown.current;
    shown.current = next.proposalId;
    setLoaded((current) => keepOrder(current, next));
    if (before === next.proposalId) {
      // An item that has suggestions again, new ones or after Undo, is up for review again, starting from those.
      setDecided((current) => new Set([...current].filter((id) => !next.queue.includes(id))));
      return;
    }
    if (before === undefined) return;
    // Another proposal starts over: its items and positions aren't the last one's.
    setDecided(new Set()); setDrafts({}); setIndex(0); setCollectionInput(""); setTagInput("");
  }, []);

  const refresh = useCallback(async () => {
    const read = ++reads.current;
    try {
      const next = await load(shown.current ?? proposalId);
      if (read !== reads.current) return;
      if (next) show(next);
      // Once everything is settled the proposal closes; keep showing the finished review rather than "nothing to review".
      else setLoaded((current) => (current ? { ...current, other: [] } : null));
    } catch {
      if (read === reads.current) setLoaded(null);
    }
  }, [proposalId, show]);

  // Undo works until this closes, so the files it may need stay until then.
  useEffect(() => holdReviewFiles(), []);

  useEffect(() => {
    void refresh();
    const channel = new BroadcastChannel(AGENT_CHANGES_CHANNEL);
    channel.onmessage = () => {
      if (!inFlight.current) void refresh();
    };
    return () => channel.close();
  }, [refresh]);

  const queue = loaded?.queue ?? [];
  const index = chosenIndex ?? Math.max(0, startItemId ? queue.indexOf(startItemId) : 0);
  const itemId = queue[index];
  const item = loaded && itemId && !decided.has(itemId) ? loaded.items[itemId] ?? null : null;
  const done = !!loaded && index >= queue.length;
  const names = loaded?.names ?? nameIndex(tags, collections);
  const isNew = !!item && !!loaded?.created.has(item.id);
  const suggested = item ? suggestedDecision(item, loaded!.effects.get(item.id) ?? [], names) : null;
  const draft = item ? drafts[item.id] : undefined;
  const decision = suggested && draft ? adjustedDecision(draft.suggested, draft.decision, suggested) : suggested;
  const remaining = queue.filter((id) => !decided.has(id)).length;
  const notify = () => window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));

  function neighbor(step: number) {
    for (let candidate = index + step; candidate >= 0 && candidate < queue.length; candidate += step) {
      if (!decided.has(queue[candidate])) return candidate;
    }
    return null;
  }
  function move(step: number) {
    if (inFlight.current) return;
    const next = neighbor(step);
    if (next === null) return;
    setIndex(next); setCollectionInput(""); setTagInput(""); setError(null); setChanged(null); setNotice("");
  }
  function update(change: Partial<ItemDecision>) {
    if (!item || !suggested || !decision) return;
    setDrafts((current) => ({ ...current, [item.id]: { suggested, decision: { ...decision, ...change } } }));
  }
  async function run(action: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true; setBusy(true); setError(null); setChanged(null);
    // A read that started before this would bring back what it settles.
    reads.current += 1;
    try {
      await action();
      notify();
    } catch (caught) {
      const say = caught instanceof AgentChangeError && caught.code === "item-changed" ? setChanged : setError;
      say(text.error(caught, t("updateFailed")));
    } finally {
      inFlight.current = false; setBusy(false);
      // Changes announced meanwhile were left for now.
      void refresh();
    }
  }
  const applyItem = () => void run(async () => {
    if (!loaded || !item || !decision) return;
    const result = await applyAgentItemDecision(loaded.proposalId, item.id, decision, { requests: loaded.requests, item: shownItem(item, loaded.names) });
    trackEvent("agent_review_decided", { decision: decision.trash ? "item_declined" : "item_applied", suggested_save: isNew });
    setHistory((entries) => [...entries, { proposalId: loaded.proposalId, itemId: item.id, changeId: result.changeId, draft }]);
    setDecided((current) => new Set([...current, item.id]));
    // The next suggestion about this item starts from what the agent suggests then.
    setDrafts((current) => ({ ...current, [item.id]: undefined }));
    setNotice(isNew ? (decision.trash ? t("notSaved") : t("savedToLibrary")) : decision.trash ? t("movedToTrash") : t("changesApplied"));
    setIndex(neighbor(1) ?? queue.length); setCollectionInput(""); setTagInput("");
  });
  const undo = () => void run(async () => {
    const previous = history.at(-1);
    if (!previous) return;
    await reopenAgentItem(previous.proposalId, previous.itemId, previous.changeId);
    setHistory((entries) => entries.slice(0, -1));
    const next = await load(previous.proposalId);
    if (!next) return;
    show(next);
    setDecided((current) => new Set([...current].filter((id) => id !== previous.itemId)));
    setDrafts((current) => ({ ...current, [previous.itemId]: previous.draft }));
    setIndex(Math.max(0, keepOrder(loaded, next).queue.indexOf(previous.itemId))); setCollectionInput(""); setTagInput("");
    setNotice(t("undoneSameItem"));
  });
  const applyRest = () => void run(async () => {
    if (!loaded) return;
    const { skipped } = await applyAgentProposal(loaded.proposalId, [], loaded.requests);
    trackEvent("agent_review_decided", { decision: "apply_rest" });
    // Files that couldn't be saved are still up for review.
    const failures = skipped.flatMap(({ why }) => (why?.kind === "saveFailed" ? [why.failure] : []));
    setDecided(new Set(queue.filter((id) => !failures.some((failure) => failure.itemId === id))));
    setLoaded({ ...loaded, other: [] });
    if (failures.length) {
      setNotice("");
      setError(text.error(filesNotSaved(failures), t("updateFailed")));
      return;
    }
    setNotice(t("appliedRest"));
  });
  const declineRest = () => void run(async () => {
    if (!loaded) return;
    await rejectAgentProposal(loaded.proposalId);
    trackEvent("agent_review_decided", { decision: "decline_rest" });
    setDecided(new Set(queue));
    setLoaded({ ...loaded, other: [] });
    setNotice(t("declinedRest"));
  });

  const label = t("agentChanges", { agent: loaded?.agentName ?? t("agentFallback") });
  const effects = item ? loaded!.effects.get(item.id) ?? [] : [];
  const noteEffect = effects.find((effect): effect is Extract<StepEffect, { kind: "note" }> => effect.kind === "note");
  const suggestedTrash = effects.some((effect) => effect.kind === "trash");
  const browseButton = (text: string) => <Button size="xs" variant="ghost" disabled={busy}>{text}</Button>;

  const organization = item && decision ? (
    <ScrollPanel className="library-review-organizer flex min-h-0 flex-col" viewportClassName="min-h-0 flex-1 overscroll-contain" viewportProps={{ "data-preview-scroll": "" }} aria-label={t("reviewItemChanges")} role="group" aria-busy={busy}>
      <div className="grid gap-3">
        <SuggestionSummary agentName={loaded!.agentName} effects={effects} reasons={loaded!.reasons.get(item.id) ?? []} />
        {isNew ? <NewItemSuggestion agentName={loaded!.agentName} decision={decision} busy={busy} update={update} /> : null}
        <CaptureOrgPanel key={item.id} variant="review" disabled={busy || decision.trash}
          collectionName={decision.collection} collectionInput={collectionInput} collectionSuggestions={collections}
          tagNames={decision.tags} tagInput={tagInput} tagSuggestions={tags}
          collectionInputLabel={t("reviewCollection")} tagInputLabel={t("reviewTags")}
          onCollectionInputChange={setCollectionInput}
          onSetCollection={(name) => { update({ collection: name }); setCollectionInput(""); }}
          onClearCollection={() => { update({ collection: null }); setCollectionInput(""); }}
          onTagInputChange={setTagInput}
          onAddTag={(name) => { if (!decision.tags.includes(name)) update({ tags: [...decision.tags, name] }); setTagInput(""); }}
          onRemoveTag={(name) => update({ tags: decision.tags.filter((tag) => tag !== name) })}
          collectionBrowseControl={<OrganizationMenu kind="collections" entries={collections} assignedIds={collections.filter((entry) => entry.name === decision.collection).map((entry) => entry.id)} busy={busy} error={error} onSelect={(name) => update({ collection: name })} onClear={() => update({ collection: null })} trigger={browseButton(t("browseFolders"))} />}
          tagBrowseControl={<OrganizationMenu kind="tags" entries={tags} assignedIds={tags.filter((entry) => decision.tags.includes(entry.name)).map((entry) => entry.id)} busy={busy} error={error} onSelect={(name) => update({ tags: [...new Set([...decision.tags, name])] })} onRemove={(tagId) => update({ tags: decision.tags.filter((tag) => tag !== tags.find((entry) => entry.id === tagId)?.name) })} trigger={browseButton(t("browseTags"))} />}
        />
        {noteEffect ? <NoteSuggestion item={item} effect={noteEffect} decision={decision} busy={busy} update={update} /> : null}
        {suggestedTrash ? <TrashSuggestion agentName={loaded!.agentName} decision={decision} busy={busy} update={update} /> : null}
      </div>
      <p className="sr-only">{t("agentHint")}</p>
    </ScrollPanel>
  ) : null;

  let primary: { label: string; icon: "check" | "back"; onClick(): void } | null = null;
  if (item) primary = { label: decision?.trash ? (isNew ? t("dontSave") : t("moveToTrash")) : isNew ? t("saveToLibrary") : t("applyChanges"), icon: "check", onClick: applyItem };
  else if (done) primary = { label: t("backToLibrary"), icon: "back", onClick: onClose };
  const footer = (
    <ReviewFooter busy={busy} canBack={neighbor(-1) !== null} canNext={neighbor(1) !== null} onBack={() => move(-1)} onNext={() => move(1)}
      primary={primary} canUndo={history.length > 0} onUndo={undo} notice={notice} error={error} />
  );

  const emptyState = <EndOfReview loaded={loaded} total={queue.length} remaining={remaining} busy={busy} onApplyRest={applyRest} onDeclineRest={declineRest} />;

  return (
    <LibraryQuickPreview item={item} index={index} count={queue.length} onMove={move}
      onClose={() => { if (!inFlight.current) onClose(); }}
      // A new item has no page until it's saved.
      onOpenItem={(entry, animate) => { if (!inFlight.current && !loaded?.created.has(entry.id)) { onClose(); onOpenItem(entry, animate); } }}
      returnFocus={returnFocus}
      review={{
        footer, organization, busy, emptyState, label,
        content: item && isNew && pendingFileIds(item) ? <PendingFileContent item={item} /> : undefined,
        description: t("agentDescription"),
        progress: changed ? <p role="alert" className="rounded-control-sm border border-border-edge bg-transparent px-2.5 py-1 text-center text-xs text-balance text-text-danger">{changed}</p> : <p role="status" aria-live="polite" className="rounded-full border border-border-edge bg-transparent px-2.5 py-1 text-center text-xs tabular-nums text-text-secondary">{done
          ? t.rich("reviewedProgress", { done: queue.length - remaining, total: queue.length, sr: srOnly })
          : t.rich("itemProgress", { index: index + 1, total: queue.length, sr: srOnly })}</p>,
      }}
    />
  );
}
