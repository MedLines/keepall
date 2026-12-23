"use client";

import { useTranslations } from "@/i18n/use-translations";
import { useDocumentTitle } from "../../document-title";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { buttonClassName } from "@/components/ui/primitives/button";
import { issueText, type StepIssue } from "@/domain/agent-changes";
import { agentDisplayName, groupEffects, reviewedItems, type ReviewGroup } from "@/domain/agent-review";
import { nameIndex } from "@/domain/agent-tools";
import type { Item } from "@/domain/item";
import {
  AGENT_CHANGES_CHANNEL, applyAgentProposal, getAgentProposal, listOpenProposals, listProposalChanges, previewAgentProposal, rejectAgentProposal, undoAgentChange,
  type KeptNote,
} from "@/persistence/agent-changes";
import { getBackupFolderSettings } from "@/persistence/backup-settings";
import { listCollections } from "@/persistence/collections";
import { getItem } from "@/persistence/items";
import { listTags } from "@/persistence/tags";
import type { Collection } from "@/domain/collection";
import type { Tag } from "@/domain/tag";
import { AgentChangesReview } from "../../agent-changes-review";
import { useAgentText } from "../../agent-text";
import { itemPageHref } from "../../item-page-navigation";
import { trackEvent } from "../../product-analytics";
import { AgentReviewPanel, AgentReviewResult, ReviewHeader, type ChangedList, type ReviewOutcome } from "./agent-review-panel";

type Loaded =
  | { status: "loading" }
  | { status: "empty" }
  | {
    status: "ready"; proposalId: string; requests: string[]; agentName: string; createdAt: number; groups: ReviewGroup[]; items: Record<string, Item>;
    conflicts: StepIssue[]; others: Array<{ id: string; agentName: string }>; backupFolder: boolean; collections: Collection[]; tags: Tag[];
  };

/**
 * What a review did to each item, from every journal entry it made: items applied one at a time and the rest at
 * once. Items with a page to open now are `live`.
 */
async function readChanged(proposalId: string): Promise<ChangedList> {
  try {
    const [entries, tags, collections] = await Promise.all([listProposalChanges(proposalId), listTags(), listCollections()]);
    const items = reviewedItems(entries, nameIndex(tags, collections));
    const current = await Promise.all(items.map((entry) => getItem(entry.item.id)));
    return { items, live: new Set(current.flatMap((item) => (item ? [item.id] : []))) };
  } catch {
    return { failed: true };
  }
}

/** Undoes every change a review applied, newest first, and returns what Undo left as it is. */
async function undoReview(proposalId: string): Promise<KeptNote[]> {
  const kept: KeptNote[] = [];
  for (const entry of (await listProposalChanges(proposalId)).reverse()) {
    if (!entry.undoneAt) kept.push(...(await undoAgentChange(entry.id)).keptNotes);
  }
  return kept;
}

const changeCount = (changed: ChangedList) => ("failed" in changed ? 0 : changed.items.reduce((total, entry) => total + entry.changes.length, 0));

async function load(): Promise<Loaded> {
  const wanted = new URLSearchParams(window.location.search).get("proposal");
  const open = await listOpenProposals();
  const proposal = open.find((entry) => entry.id === wanted) ?? open[0];
  if (!proposal) return { status: "empty" };
  const [preview, backup, collections, tags] = await Promise.all([previewAgentProposal(proposal.id), getBackupFolderSettings().catch(() => null), listCollections(), listTags()]);
  if (!preview) return { status: "empty" };
  return {
    status: "ready",
    proposalId: proposal.id,
    requests: preview.steps.map((step) => step.id),
    agentName: agentDisplayName(proposal.agentName),
    createdAt: proposal.createdAt,
    groups: groupEffects(preview.steps),
    items: preview.items,
    // The same problem from two suggestions shows once.
    conflicts: [...new Map(preview.steps.flatMap((step) => step.issues).map((issue) => [issueText(issue), issue])).values()],
    others: open.filter((entry) => entry.id !== proposal.id).map((entry) => ({ id: entry.id, agentName: agentDisplayName(entry.agentName) })),
    backupFolder: !!backup?.enabled,
    collections,
    tags,
  };
}

export function AgentReview() {
  const t = useTranslations("AgentReview");
  useDocumentTitle([t("pageTitle")]);
  const text = useAgentText();
  const [loaded, setLoaded] = useState<Loaded>({ status: "loading" });
  const [excluded, setExcluded] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ outcome: ReviewOutcome; proposalId: string } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState<string | null>(null);
  // The one-at-a-time review, opened here on top of the overview rather than in the library.
  const [reviewing, setReviewing] = useState<{ itemId: string | null; from: HTMLElement | null } | null>(null);
  const finished = useRef(false);
  // While the one-at-a-time review is open it keeps itself current; the overview reloads when it closes, so the
  // last item's save can't swap the open review for "Nothing to review".
  const reviewingOpen = useRef(false);
  useEffect(() => { reviewingOpen.current = reviewing !== null; }, [reviewing]);

  const show = useCallback((next: Loaded) => {
    setLoaded(next);
    setNow(Date.now());
  }, []);

  useEffect(() => {
    load().then(show, () => show({ status: "empty" }));
    // The agent may keep suggesting while the review is open; show new suggestions as they arrive.
    const channel = new BroadcastChannel(AGENT_CHANGES_CHANNEL);
    channel.onmessage = () => {
      if (!finished.current && !reviewingOpen.current) load().then(show, () => {});
    };
    return () => channel.close();
  }, [show]);

  if (done) {
    const next = loaded.status === "ready" ? loaded.others[0] : undefined;
    return (
      <AgentReviewResult
        outcome={done.outcome}
        busy={busy}
        next={next}
        onUndo={async () => {
          setBusy(true);
          try {
            const kept = await undoReview(done.proposalId);
            setDone({ ...done, outcome: { ...done.outcome, undone: { kept }, changed: await readChanged(done.proposalId) } });
          } finally {
            setBusy(false);
          }
        }}
      />
    );
  }

  if (loaded.status === "loading") return <p className="py-10 text-sm text-text-secondary">{t("loading")}</p>;
  if (loaded.status === "empty") {
    return (
      <ReviewHeader>
        <h1 className="mt-5 text-2xl font-semibold tracking-heading text-text-primary sm:text-3xl">{t("nothing")}</h1>
        <p className="mt-1 text-sm text-text-secondary">{t("nothingDescription")}</p>
        <Link href="/" className={buttonClassName({ variant: "primary", className: "mt-5" })}>{t("openLibrary")}</Link>
      </ReviewHeader>
    );
  }

  const ready = loaded;
  async function decide(action: () => Promise<{ outcome: ReviewOutcome; proposalId: string }>) {
    setBusy(true);
    setError(null);
    finished.current = true;
    try {
      setDone(await action());
      setLoaded(await load());
    } catch (error) {
      finished.current = false;
      setError(text.error(error, t("actionFailed")));
    } finally {
      setBusy(false);
    }
  }

  /**
   * After the one-at-a-time review closes: a review it finished (every item settled, or the rest applied or declined)
   * shows the same result as Apply all, with every item it changed. One still open reloads the overview.
   */
  async function settle() {
    const proposal = await getAgentProposal(ready.proposalId).catch(() => undefined);
    if (proposal && proposal.status !== "open") {
      const changed = await readChanged(ready.proposalId);
      const applied = changeCount(changed);
      if (applied || "failed" in changed || proposal.status === "rejected") {
        finished.current = true;
        setDone({
          proposalId: ready.proposalId,
          outcome: {
            agentName: ready.agentName, applied, skipped: proposal.result?.skipped ?? [], backup: proposal.result?.backup ?? { status: "off" },
            undone: null, declined: !applied && proposal.status === "rejected", changed,
          },
        });
        load().then(setLoaded, () => {});
        return;
      }
    }
    load().then(show, () => show({ status: "empty" }));
  }

  return (
    <>
      {error ? <p role="alert" className="mb-4 text-sm text-text-danger">{error}</p> : null}
      {reviewing ? (
        <AgentChangesReview
          collections={ready.collections}
          tags={ready.tags}
          startItemId={reviewing.itemId ?? undefined}
          proposalId={ready.proposalId}
          onClose={() => {
            setReviewing(null);
            void settle();
          }}
          onOpenItem={(item) => window.open(itemPageHref(item.id, "/"), "_blank", "noopener")}
          returnFocus={() => reviewing.from}
        />
      ) : null}
      <AgentReviewPanel
      agentName={ready.agentName}
      createdAt={ready.createdAt}
      now={now}
      groups={ready.groups}
      items={ready.items}
      conflicts={ready.conflicts}
      excluded={excluded}
      backupFolder={ready.backupFolder}
      busy={busy}
      onReview={(itemId, from) => setReviewing({ itemId, from })}
      onToggle={(keys, include) => setExcluded((current) => {
        const next = new Set(current);
        for (const key of keys) {
          if (include) next.delete(key);
          else next.add(key);
        }
        return next;
      })}
      onApply={() => void decide(async () => {
        const result = await applyAgentProposal(ready.proposalId, [...excluded], ready.requests);
        trackEvent("agent_review_decided", { decision: "apply_all", applied: result.effects ?? result.applied.length, excluded: excluded.size });
        return {
          proposalId: ready.proposalId,
          outcome: { agentName: ready.agentName, applied: result.effects ?? result.applied.length, skipped: result.skipped, backup: result.backup, undone: null, declined: false, changed: await readChanged(ready.proposalId) },
        };
      })}
      onDecline={() => void decide(async () => {
        await rejectAgentProposal(ready.proposalId);
        trackEvent("agent_review_decided", { decision: "decline_all" });
        return { proposalId: ready.proposalId, outcome: { agentName: ready.agentName, applied: 0, skipped: [], backup: { status: "off" }, undone: null, declined: true } };
      })}
      />
    </>
  );
}
