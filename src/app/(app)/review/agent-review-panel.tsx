"use client";

import Link from "next/link";
import { useId, useRef, type ReactNode } from "react";
import { Button, buttonClassName } from "@/components/ui/primitives/button";
import { Tooltip } from "@/components/ui/primitives/tooltip";
import { itemNote, itemNoteFormat, type StepEffect, type StepIssue } from "@/domain/agent-changes";
import type { KeptNote, SkippedStep } from "@/persistence/agent-changes";
import { useAgentText } from "../../agent-text";
import { reviewSummary, type ChangedItem, type ReviewGroup } from "@/domain/agent-review";
import { itemListTitle, type Item } from "@/domain/item";
import { cn } from "@/lib/utils";
import { ItemTypeBadge } from "../../item-type-icon";
import { LibraryItemMedia } from "../../library-item-media";
import { LibraryTextPreview } from "../../library-text-preview";
import { PendingFileThumbnail, pendingFileIds } from "../../pending-file-preview";
import { LibrarySelectionControl } from "../../library-selection-control";
import { NoteCompareButton } from "../../note-diff-view";
import { itemPageHref } from "../../item-page-navigation";
import { ItemThumbnail } from "../../agent-item-thumbnail";
import { ArrowLeftIcon, EyeIcon, NoteIcon } from "@/components/ui/primitives/icons";
import { useFormatLocale, useTranslations, type Translations } from "@/i18n/use-translations";
import { useAgo } from "../../use-ago";

export type AgentReviewPanelProps = {
  agentName: string;
  createdAt: number;
  now: number;
  groups: ReviewGroup[];
  items: Record<string, Item>;
  /** Why some suggestions can't apply as they stand. */
  conflicts: StepIssue[];
  /** Effect keys the reviewer left out. */
  excluded: ReadonlySet<string>;
  backupFolder: boolean;
  busy: boolean;
  onToggle(keys: readonly string[], include: boolean): void;
  /** Opens the one-at-a-time review at this item, or at the first one. */
  onReview(itemId: string | null, from: HTMLElement | null): void;
  onApply(): void;
  onDecline(): void;
};

/** The library card's corner selection control, exactly as library-item.tsx places it. */
const TILE_CONTROL = "library-card-media-chrome library-card-corner-control library-card-corner-start absolute z-20 flex items-center justify-center";
// Positioned, so the control's enlarged hit area stays around it instead of covering the page.
const ROW_CONTROL = "library-card-media-chrome library-card-corner-control relative flex shrink-0 items-center justify-center";

type AgentReviewText = Translations<"AgentReview">;

/** Images saved from the web are titled by their site, which says nothing in a grid of them; use the caption or file name. */
function title(t: AgentReviewText, item: Item | undefined) {
  if (!item) return t("untitled");
  if (item.type === "image") return item.caption.trim() || item.sourceFileName?.replace(/\.[^.]+$/, "") || t("image");
  return itemListTitle(item) || t("untitled");
}

type Target = (itemId: string, from: HTMLElement) => void;

/**
 * The item's own picture, or for a note its text the way library cards show it. On a tile the selection control
 * sits in the top corner, so the text starts below it.
 */
function Thumbnail({ item, compact = false }: { item: Item; compact?: boolean }) {
  if (item.type === "note") {
    if (compact) return <span className="flex size-full items-center justify-center"><NoteIcon className="size-5 text-text-secondary" /></span>;
    return (
      <span className="library-reading-inset media-squircle-inset flex size-full flex-col text-start">
        <span aria-hidden="true" className="block h-8 shrink-0" />
        <LibraryTextPreview text={item.content} markdown={item.format === "markdown"} />
        <ItemTypeBadge item={item} />
      </span>
    );
  }
  // Files the agent sent aren't saved yet; show them from where they wait.
  if (pendingFileIds(item)) return compact ? <span className="flex size-full items-center justify-center"><NoteIcon className="size-5 text-text-secondary" /></span> : <PendingFileThumbnail item={item} />;
  return <LibraryItemMedia item={item} variant="card" sharedTransition={false} />;
}

/**
 * A library card (same shell, squircle media, and corner control). Clicking it or pressing Space opens the review
 * at this item; the corner control includes it or leaves it out of Apply all.
 */
function Tile({ item, itemId, keys, excluded, onToggle, saved, review, focus }: {
  item: Item | undefined; itemId: string; keys: readonly string[]; excluded: ReadonlySet<string>; onToggle: AgentReviewPanelProps["onToggle"]; saved: boolean;
  review: Target; focus: Target;
}) {
  const included = keys.some((key) => !excluded.has(key));
  const t = useTranslations("AgentReview");
  const name = title(t, item);
  const media = (
    <div className="library-card-media relative">
      <div className="aspect-4/5 w-full">{item ? <Thumbnail item={item} /> : null}</div>
    </div>
  );
  return (
    <li className="min-w-0">
      <div className={cn("library-card group relative flex flex-col rounded-card p-2", !included && "opacity-(--opacity-disabled)")}>
        <LibrarySelectionControl label={t("include", { name })} className={TILE_CONTROL} visible selected={included} disabled={false} onToggle={() => onToggle(keys, !included)} />
        {saved ? (
          // oxlint-disable-next-line design-system/no-rebuilt-primitives -- a whole-card hit area around the card's content, not a button control
          <button type="button" className="library-card-open control-shape-none block text-start" aria-label={t("review", { name })} aria-keyshortcuts="Space"
            onClick={(event) => review(itemId, event.currentTarget)} onFocus={(event) => focus(itemId, event.currentTarget)}>{media}</button>
        ) : media}
        <p className="mt-2 truncate px-2 text-xs text-text-card-meta">{name}</p>
      </div>
    </li>
  );
}

function NoteRow({ effect, item, excluded, onToggle }: { effect: Extract<StepEffect, { kind: "note" }>; item: Item | undefined } & Pick<AgentReviewPanelProps, "excluded" | "onToggle">) {
  const before = effect.before.trim();
  const appended = !before || effect.after.startsWith(before);
  const included = !excluded.has(effect.key);
  const t = useTranslations("AgentReview");
  const name = title(t, item);
  return (
    <li className={cn("flex items-start gap-3 border-t border-border-control pt-4 first:border-t-0 first:pt-0", !included && "opacity-(--opacity-disabled)")}>
      <LibrarySelectionControl label={t("includeNote", { title: name })} className={ROW_CONTROL} visible selected={included} disabled={false} onToggle={() => onToggle([effect.key], !included)} />
      <div className="size-16 shrink-0 overflow-hidden rounded-control-md border border-border-control bg-bg-raised">{item ? <Thumbnail item={item} compact /> : null}</div>
      <div className="min-w-0 flex-1 text-sm leading-6">
        <p dir="auto" className="font-medium text-text-primary">{name}</p>
        {before ? <p className={cn("mt-1 line-clamp-2", appended ? "text-text-secondary" : "text-text-danger line-through")}>{before}</p> : null}
        <p className="mt-1 whitespace-pre-wrap rounded-control-xs bg-bg-selected px-2 py-1 text-text-primary">{appended ? effect.after.slice(before.length).trim() : effect.after}</p>
        <div className="mt-2">
          <NoteCompareButton title={name} before={effect.before} after={effect.after} format={item ? itemNoteFormat(item) : "plain"}
            included={included} onIncludedChange={(include) => onToggle([effect.key], include)} />
        </div>
      </div>
    </li>
  );
}

function Group({ group, items, excluded, onToggle, review, focus }: { group: ReviewGroup; review: Target; focus: Target } & Pick<AgentReviewPanelProps, "items" | "excluded" | "onToggle">) {
  const headingId = `group-${group.id}`;
  const keys = group.effects.map((effect) => effect.key);
  const chosen = keys.filter((key) => !excluded.has(key)).length;
  const t = useTranslations("AgentReview");
  const common = useTranslations("Common");
  const text = useAgentText();
  const itemsOrChanges = group.itemIds.length ? t("items", { count: group.itemIds.length }) : t("changes", { count: group.effects.length });
  const keysFor = (itemId: string) => group.effects.filter((effect) => "itemId" in effect && effect.itemId === itemId).map((effect) => effect.key);
  return (
    <section aria-labelledby={headingId} className="library-panel border border-border-control bg-bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 id={headingId} className={cn("text-base font-semibold", group.caution ? "text-text-danger" : "text-text-primary")}>{text.groupTitle(group.title)}</h2>
          <p className="mt-0.5 text-xs text-text-secondary">
            {chosen < keys.length ? t("withIncluded", { summary: itemsOrChanges, count: chosen }) : itemsOrChanges}
          </p>
          {group.reasons.map((reason) => <p key={reason} className="mt-2 text-sm leading-6 text-text-secondary">{common("quoted", { text: reason })}</p>)}
        </div>
        <Button onClick={() => onToggle(keys, chosen < keys.length)}>{chosen < keys.length ? t("includeAll") : t("leaveOutAll")}</Button>
      </div>
      {group.kind === "note" ? (
        <ul className="mt-4 space-y-4">
          {group.effects.map((effect) => effect.kind === "note" ? <NoteRow key={effect.key} effect={effect} item={items[effect.itemId]} excluded={excluded} onToggle={onToggle} /> : null)}
        </ul>
      ) : group.itemIds.length ? (
        <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
          {group.itemIds.map((itemId) => (
            <Tile key={itemId} itemId={itemId} item={items[itemId]} keys={keysFor(itemId)} excluded={excluded} onToggle={onToggle} saved review={review} focus={focus} />
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export function ReviewHeader({ children }: { children: ReactNode }) {
  const t = useTranslations("AgentReview");
  return (
    <header>
      <Link href="/settings#agents-connect-heading" className={buttonClassName({ size: "lg" })}>
        <ArrowLeftIcon />
        <span>{t("agents")}</span>
      </Link>
      {children}
    </header>
  );
}

function summaryLine(t: AgentReviewText, locale: string | undefined, groups: readonly ReviewGroup[]) {
  const summary = reviewSummary(groups);
  const parts = [
    summary.collections ? t("collections", { count: summary.collections }) : "",
    summary.tags ? t("tags", { count: summary.tags }) : "",
    summary.notes ? t("notes", { count: summary.notes }) : "",
    summary.trash ? t("toTrash", { count: summary.trash }) : "",
  ].filter(Boolean);
  const items = t("items", { count: summary.items });
  return parts.length ? t("summaryWithParts", { items, parts: new Intl.ListFormat(locale, { type: "unit", style: "short" }).format(parts) }) : items;
}

/** All of an agent's suggestions at once, as pictures of the items they change, grouped by what they do. */
export function AgentReviewPanel(props: AgentReviewPanelProps) {
  const { agentName, createdAt, now, groups, conflicts, excluded, backupFolder, busy, onReview, onApply, onDecline } = props;
  const focused = useRef<{ itemId: string; from: HTMLElement } | null>(null);
  const t = useTranslations("AgentReview");
  const text = useAgentText();
  const locale = useFormatLocale();
  const ago = useAgo();
  const conflictLines = conflicts.map(text.issue);
  const focus: Target = (itemId, from) => {
    focused.current = { itemId, from };
  };
  // Cards are buttons, so Space on a focused card reviews it, like Space previews in the library.
  const review: Target = (itemId, from) => onReview(itemId, from);
  const total = groups.reduce((sum, group) => sum + group.effects.length, 0);
  const chosen = groups.reduce((sum, group) => sum + group.effects.filter((effect) => !excluded.has(effect.key)).length, 0);
  return (
    <div className="space-y-4">
      <ReviewHeader>
        <h1 className="mt-5 text-2xl font-semibold tracking-heading text-text-primary sm:text-3xl">{t("title", { agent: agentName })}</h1>
        <p className="mt-1 text-sm text-text-secondary">
          {t("intro", { when: ago(createdAt, now), summary: summaryLine(t, locale, groups) })}
        </p>
        <p className="mt-1 text-xs text-text-secondary">
          {backupFolder ? t("copyNoteBackup") : t("copyNote")}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Tooltip content={t("reviewTooltip")} describe={false}>
            <Button aria-keyshortcuts="Space" aria-haspopup="dialog" size="lg"
              onClick={(event) => onReview(focused.current?.itemId ?? null, event.currentTarget)}>
              <EyeIcon /><span>{t("reviewOneAtATime")}</span>
            </Button>
          </Tooltip>
        </div>
      </ReviewHeader>
      {conflictLines.length ? (
        <div role="note" className="library-panel border border-border-control bg-bg-surface p-4 text-sm leading-6">
          <p className="font-medium text-text-warning">{t("conflictsTitle")}</p>
          <ul className="mt-1 text-text-secondary">{conflictLines.map((conflict) => <li key={conflict}>{conflict}</li>)}</ul>
        </div>
      ) : null}
      {groups.map((group) => <Group key={group.id} group={group} {...props} review={review} focus={focus} />)}
      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 library-panel border border-border-control bg-bg-surface p-3 sm:p-4">
        <p className="text-sm text-text-secondary">{chosen === total ? t("allIncluded", { count: total }) : t("someIncluded", { chosen, count: total })}</p>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={onDecline}>{t("declineAll")}</Button>
          <Button variant="primary" disabled={busy || !chosen} onClick={onApply}>{busy ? t("applying") : t("apply", { count: chosen })}</Button>
        </div>
      </div>
    </div>
  );
}

export type ReviewOutcome = {
  agentName: string;
  applied: number;
  skipped: SkippedStep[];
  backup: { status: "saved" | "off" } | { status: "failed"; message: string };
  undone: { kept: KeptNote[] } | null;
  declined: boolean;
  /** Every item the review changed, read from its journal entries; `failed` when they couldn't be read. */
  changed?: ChangedList;
};

/** Items a review changed, and which of them have a page to open now (not in Trash, not gone). */
export type ChangedList = { items: ChangedItem[]; live: ReadonlySet<string> } | { failed: true };

function changedHeading(t: AgentReviewText, items: readonly ChangedItem[]) {
  const kept = items.filter((entry) => entry.state === "kept").length;
  const undone = items.filter((entry) => entry.state === "undone").length;
  if (kept) return t("undoneWithKept", { count: undone, kept });
  if (undone) return t("undoneItems", { count: undone });
  return t("changedItems", { count: items.length });
}

function outcomeHeading(t: AgentReviewText, outcome: ReviewOutcome) {
  if (outcome.declined) return t("declined");
  if (outcome.undone) return outcome.undone.kept.length ? t("undonePartly") : t("undone");
  return t("applied", { count: outcome.applied });
}

function appliedLine(t: AgentReviewText, backup: ReviewOutcome["backup"]) {
  if (backup.status === "saved") return t("backupSaved");
  if (backup.status === "failed") return t("backupFailed", { message: backup.message });
  return t("undoLater");
}

/**
 * Every item a review changed or saved, each with what happened to it and a link to its page while it has one (not
 * in Trash, not gone). After Undo, rows say whether the item is back as it was or was kept because it changed again.
 */
export function ChangedItems({ items, live }: { items: readonly ChangedItem[]; live: ReadonlySet<string> }) {
  const t = useTranslations("AgentReview");
  const text = useAgentText();
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="library-panel border border-border-control bg-bg-surface p-4 sm:p-5">
      <h2 id={headingId} className="text-base font-semibold text-text-primary">{changedHeading(t, items)}</h2>
      <ul className="mt-3 grid gap-x-4 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">
        {items.map(({ item, before, changes, state }) => {
          const name = title(t, item);
          const compare = state === "applied" && changes.some((change) => change.kind === "note");
          let label = changes.map(text.itemChange).join(" · ");
          if (state === "undone") label = t("itemUndone");
          if (state === "kept") label = t("itemKept");
          return (
            <li key={item.id} className={cn("flex min-w-0 items-center gap-3 py-2", state === "undone" && "opacity-(--opacity-disabled)")}>
              <ItemThumbnail item={item} />
              <div className="min-w-0 flex-1">
                {live.has(item.id)
                  ? <Link href={itemPageHref(item.id, "/")} dir="auto" className="block truncate text-sm font-medium text-text-primary underline-offset-2 hover:underline">{name}</Link>
                  : <p dir="auto" className="truncate text-sm font-medium text-text-primary">{name}</p>}
                <p className={cn("truncate text-xs", state === "kept" ? "text-text-warning" : "text-text-secondary")}>{label}</p>
              </div>
              {compare ? <NoteCompareButton title={name} before={before ? itemNote(before) : ""} after={itemNote(item)} format={itemNoteFormat(item)} /> : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** What happened, with Undo right where the change was made. */
export function AgentReviewResult({ outcome, busy, onUndo, next }: { outcome: ReviewOutcome; busy: boolean; onUndo?: () => void; next?: { id: string; agentName: string } }) {
  const t = useTranslations("AgentReview");
  const common = useTranslations("Common");
  const text = useAgentText();
  // Results from before the data existed say "Not chosen" in English.
  const skipped = outcome.skipped.filter((entry) => (entry.why ? entry.why.kind !== "notChosen" : entry.reason !== "Not chosen"))
    .map((entry) => common("labelValue", { label: text.step(entry.summary ?? entry.text), value: text.skipReason(entry) }));
  const kept = outcome.undone?.kept.map(text.kept) ?? [];
  const applied = !outcome.declined && !outcome.undone;
  return (
    <div className="space-y-4">
      <ReviewHeader>
        <div role="status"><h1 className="mt-5 text-2xl font-semibold tracking-heading text-text-primary sm:text-3xl">{outcomeHeading(t, outcome)}</h1></div>
        {applied ? <p className="mt-1 text-sm text-text-secondary">{appliedLine(t, outcome.backup)}</p> : null}
      </ReviewHeader>
      {kept.length ? (
        <ul className="library-panel border border-border-control bg-bg-surface p-4 text-sm leading-6 text-text-warning">{kept.map((note) => <li key={note}>{note}</li>)}</ul>
      ) : null}
      {skipped.length && !outcome.undone ? (
        <div className="library-panel border border-border-control bg-bg-surface p-4 text-sm leading-6">
          <p className="font-medium text-text-primary">{t("skipped")}</p>
          <ul className="mt-1 text-text-secondary">{skipped.map((line, index) => <li key={index}>{line}</li>)}</ul>
        </div>
      ) : null}
      {outcome.changed && !outcome.declined ? ("failed" in outcome.changed
        ? <p role="alert" className="text-sm text-text-danger">{t("changedItemsFailed")}</p>
        : outcome.changed.items.length ? <ChangedItems items={outcome.changed.items} live={outcome.changed.live} /> : null) : null}
      <div className="flex flex-wrap gap-2">
        <Link href="/" className={buttonClassName({ variant: "primary" })}>{t("openLibrary")}</Link>
        {onUndo && applied && outcome.applied ? <Button disabled={busy} onClick={onUndo}>{busy ? t("undoing") : t("undo")}</Button> : null}
        {next ? <Link href={`/review?proposal=${encodeURIComponent(next.id)}`} className={buttonClassName()}>{t("reviewNext", { agent: next.agentName })}</Link> : null}
      </div>
    </div>
  );
}
