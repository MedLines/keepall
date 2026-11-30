"use client";

import { captureStyles } from "./capture-styles";
import { useTranslations } from "@/i18n/use-translations";
import { IsolatedText, USER_TEXT } from "@/i18n/isolated-text";

import { type ReactNode, type KeyboardEvent, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CaptureOrgBrowser } from "./capture-org-browser";
import { CheckIcon, CloseIcon, CollectionIcon, HashIcon, PlusIcon } from "@/components/ui/icons";
import type { OrgNameSuggestion } from "./org-name-suggest";
import { Button } from "@/components/ui/button";

type Props = {
  tagNames: string[];
  tagInput: string;
  collectionName: string | null;
  collectionInput: string;
  tagSuggestions: OrgNameSuggestion[];
  collectionSuggestions: OrgNameSuggestion[];
  disabled: boolean;
  variant?: "review";
  collectionBrowseControl?: ReactNode;
  tagBrowseControl?: ReactNode;
  selection?: {
    partialTagNames: string[];
    collectionMixed: boolean;
    onRemoveAllTags: () => void;
  };
  tagInputLabel?: string;
  collectionInputLabel?: string;
  tagError?: string | null;
  collectionError?: string | null;
  onTagInputChange: (value: string) => void;
  onAddTag: (name: string) => void;
  onRemoveTag: (name: string) => void;
  onCollectionInputChange: (value: string) => void;
  onSetCollection: (name: string) => void;
  onClearCollection: () => void;
};

const PICK_CHIP = captureStyles["choice"];

const PICK_CHIP_OUTLINE = captureStyles["choice-idle"];

const PICK_CHIP_SELECTED = captureStyles["choice-selected"];

const COMPACT_CHOICE_LIMIT = 6;

function useSuggestionRows(ref: React.RefObject<HTMLUListElement | null>, count: number, resetKey: string, rowLimit = 2) {
  const [visibleCount, setVisibleCount] = useState(count);

  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => setVisibleCount(count));
    return () => cancelAnimationFrame(frame);
  }, [count, resetKey]);
  useLayoutEffect(() => {
    if (visibleCount !== count || !ref.current) return;
    const choices = [...ref.current.children] as HTMLElement[];
    const rows = new Set<number>();
    const limit = choices.findIndex((choice) => {
      rows.add(choice.offsetTop);
      return rows.size > rowLimit;
    });
    if (limit >= 0) {
      const frame = requestAnimationFrame(() => setVisibleCount(limit));
      return () => cancelAnimationFrame(frame);
    }
  }, [count, ref, resetKey, visibleCount, rowLimit]);

  useEffect(() => {
    const container = ref.current?.parentElement;
    if (!container || typeof ResizeObserver === "undefined") return;
    let width = container.clientWidth;
    const observer = new ResizeObserver(() => {
      if (container.clientWidth === width) return;
      width = container.clientWidth;
      setVisibleCount(count);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [count, ref]);

  return visibleCount;
}

type SectionHeaderProps = {
  inputId: string;
  label: string;
  kind: "collection" | "tag";
  browseLabel: string;
  showBrowse: boolean;
  disabled: boolean;
  onBrowse: (trigger: HTMLButtonElement) => void;
  browseControl?: ReactNode;
};

function SectionHeader({
  inputId,
  label,
  kind,
  browseLabel,
  showBrowse,
  disabled,
  onBrowse,
  browseControl,
}: SectionHeaderProps) {
  return (
    <div className={captureStyles["org-head"]}>
      <h3>
        <label
          htmlFor={inputId}
          className={captureStyles["org-title"]}
        >
          {kind === "collection" ? <CollectionIcon className="size-4" /> : <HashIcon className="size-4" />}
          {label}
        </label>
      </h3>
      {browseControl ?? (showBrowse ? (
        // oxlint-disable-next-line design-system/no-rebuilt-primitives -- a 28px text-xs browse trigger that no Button size draws
        <button
          className={captureStyles["browse-trigger"]}
          type="button"
          disabled={disabled}
          onClick={event => onBrowse(event.currentTarget)}
        >
          {browseLabel}
        </button>
      ) : null)}
    </div>
  );
}

function compactChoices(
  entries: OrgNameSuggestion[],
  query: string,
  selectedName?: string | null,
  limit = COMPACT_CHOICE_LIMIT,
) {
  const normalized = query.trim().toLowerCase();
  if (normalized) {
    return entries
      .filter((entry) => entry.name.toLowerCase().includes(normalized))
      .slice(0, limit);
  }

  const selected = selectedName
    ? entries.find((entry) => entry.name === selectedName)
    : undefined;
  const ordered = selected
    ? [selected, ...entries.filter((entry) => entry.id !== selected.id)]
    : entries;
  return ordered.slice(0, limit);
}

type BrowserSlotProps = Pick<
  Props,
  "collectionName" | "tagNames" | "disabled" | "onSetCollection" | "onAddTag" | "selection"
> & {
  browserKind: "collection" | "tag" | null;
  collectionSuggestions: OrgNameSuggestion[];
  unusedTags: OrgNameSuggestion[];
  onClose: () => void;
  returnFocus: () => HTMLElement | null;
};

function BrowserSlot({
  selection,
  browserKind,
  collectionName,
  tagNames,
  collectionSuggestions,
  unusedTags,
  disabled,
  onSetCollection,
  onAddTag,
  onClose,
  returnFocus,
}: BrowserSlotProps) {
  if (!browserKind) {
    return null;
  }

  const isCollection = browserKind === "collection";
  return (
    <CaptureOrgBrowser
      key={browserKind}
      kind={browserKind}
      suggestions={isCollection ? collectionSuggestions : unusedTags}
      selectedNames={
        isCollection ? (selection?.collectionMixed ? [] : collectionName ? [collectionName] : []) : tagNames.filter(name => !selection?.partialTagNames.includes(name))
      }
      disabled={disabled}
      onChoose={isCollection ? onSetCollection : onAddTag}
      onClose={onClose}
      returnFocus={returnFocus}
    />
  );
}

function NoMatches({
  query,
  totalCount,
  visibleCount,
  children,
}: {
  query: string;
  totalCount: number;
  visibleCount: number;
  children: string;
}) {
  if (!query || totalCount === 0 || visibleCount > 0) {
    return null;
  }
  return <p className="text-xs text-text-secondary">{children}</p>;
}

function CreateButton({
  query,
  matchesExisting,
  kind,
  disabled,
  onCreate,
  inline = false,
}: {
  query: string;
  matchesExisting: boolean;
  kind: "collection" | "tag";
  disabled: boolean;
  onCreate: () => void;
  inline?: boolean;
}) {
  const t = useTranslations("Organizer");
  if (!query || matchesExisting) {
    return null;
  }
  const namedKey = kind === "collection" ? "createNamedCollection" : "createNamedTag";
  const named = t(namedKey, { name: query });
  return (
    <Button
      size="sm" className="max-w-full self-start justify-start text-start"
      aria-label={inline ? named : undefined}
      title={inline ? named : undefined}
      disabled={disabled}
      onClick={onCreate}
    >
      <PlusIcon />
      <span className="break-words">{inline ? t(kind === "collection" ? "createCollection" : "createTag") : <IsolatedText message={t(namedKey, { name: USER_TEXT })} text={query} />}</span>
    </Button>
  );
}

type CollectionSectionProps = Pick<
  Props,
  | "selection"
  | "collectionInputLabel"
  | "collectionError"
  | "collectionName"
  | "collectionInput"
  | "collectionSuggestions"
  | "disabled"
  | "onCollectionInputChange"
  | "onSetCollection"
  | "onClearCollection"
> & { onBrowse: (trigger: HTMLButtonElement) => void; variant?: Props["variant"]; browseControl?: ReactNode };

function CollectionSection({
  selection,
  collectionInputLabel,
  collectionError,
  collectionName,
  collectionInput,
  collectionSuggestions,
  disabled,
  onCollectionInputChange,
  onSetCollection,
  onClearCollection,
  onBrowse,
  variant,
  browseControl,
}: CollectionSectionProps) {
  const t = useTranslations("Organizer");
  const inputId = useId();
  const query = collectionInput.trim();
  const visible = compactChoices(
    collectionSuggestions,
    collectionInput,
    collectionName,
  );
  const selectedCollection = collectionName
    ? collectionSuggestions.find((entry) => entry.name === collectionName) ?? { id: collectionName, name: collectionName }
    : null;
  const otherCollections = selectedCollection
    ? visible.filter((entry) => entry.name !== selectedCollection.name)
    : visible;
  const suggestionsRef = useRef<HTMLUListElement>(null);
  const prefixCount = Number(!!selectedCollection) + Number(variant !== "review" || !query);
  const visibleCount = useSuggestionRows(suggestionsRef, otherCollections.length + prefixCount, `${collectionInput}:${collectionName}`);
  const matchesExisting = collectionSuggestions.some(
    (entry) => entry.name.toLowerCase() === query.toLowerCase(),
  );
  const canCreate = !!query && visible.length === 0 && !collectionName?.toLowerCase().includes(query.toLowerCase());
  const createCollection = () => {
    onSetCollection(query);
    onCollectionInputChange("");
  };

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || event.metaKey || event.ctrlKey) {
      return;
    }
    event.preventDefault();
    if (!query || disabled) {
      return;
    }
    onSetCollection(variant === "review" && visible.length ? visible[0].name : query);
    onCollectionInputChange("");
  }

  const choices = (
      <ul ref={suggestionsRef} className={`flex gap-1.5 ${variant === "review" ? "w-max flex-nowrap" : "max-h-[3.875rem] flex-wrap overflow-hidden"}`} aria-label={t("collections")}>
        {variant === "review" && canCreate ? <li><CreateButton inline query={query} matchesExisting={false} kind="collection" disabled={disabled} onCreate={createCollection} /></li> : <>
        {selectedCollection ? (
          <li>
            {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- a capture picker chip (28px, text-xs) that no Button size draws */}
            <button className={`${PICK_CHIP} ${PICK_CHIP_SELECTED}`} type="button" disabled={disabled} aria-pressed="true" onClick={() => onSetCollection(selectedCollection.name)}>
              <CheckIcon className="size-3.25" />
              <span className="max-w-48 truncate">{selectedCollection.name}</span>
            </button>
          </li>
        ) : null}
        {variant !== "review" || !query ? <li>
          {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- a capture picker chip (28px, text-xs) that no Button size draws */}
          <button className={`${PICK_CHIP} ${collectionName === null && !selection?.collectionMixed ? PICK_CHIP_SELECTED : PICK_CHIP_OUTLINE}`} type="button" disabled={disabled} aria-pressed={collectionName === null && !selection?.collectionMixed} onClick={onClearCollection}>{t("unsorted")}</button>
        </li> : null}
        {otherCollections.slice(0, Math.max(0, visibleCount - prefixCount)).map(entry => (
          <li key={entry.id}>
            {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- a capture picker chip (28px, text-xs) that no Button size draws */}
            <button className={`${PICK_CHIP} ${PICK_CHIP_OUTLINE}`} type="button" disabled={disabled} aria-pressed="false" onClick={() => onSetCollection(entry.name)}>
              <span className="max-w-48 truncate">{entry.name}</span>
            </button>
          </li>
        ))}
        </>}
      </ul>
  );

  return (
    <section className={captureStyles["org-section"]}>
      {variant !== "review" ? <SectionHeader
        inputId={inputId} label={t("collection")} kind="collection" browseLabel={t("browseCollections")}
        showBrowse={collectionSuggestions.length > 0} disabled={disabled} onBrowse={onBrowse} browseControl={browseControl}
      /> : null}
      <div className={captureStyles["org-search-wrap"]}>
        {variant === "review" ? <CollectionIcon className="size-4" /> : <PlusIcon className="size-4" />}
        <input autoComplete="off"
          className={captureStyles["org-search"]}
          disabled={disabled} id={inputId} aria-label={collectionInputLabel}
          placeholder={variant === "review" ? t("findCollection") : collectionSuggestions.length > 0 ? t("findOrCreateCollection") : t("collectionName")}
          value={collectionInput} onChange={event => onCollectionInputChange(event.target.value)} onKeyDown={onKeyDown}
        />
        {variant === "review" ? browseControl : null}
      </div>
      {variant === "review" ? <ScrollArea orientation="horizontal" className="h-8" viewportClassName="overscroll-contain">{choices}</ScrollArea> : choices}
      {selection?.collectionMixed ? <p className="text-xs text-text-secondary">{t("mixedCollections")}</p> : null}
      {variant !== "review" ? <NoMatches
        query={query}
        totalCount={collectionSuggestions.length}
        visibleCount={visible.length}
      >
        {t("noMatchingCollections")}
      </NoMatches> : null}
      {collectionError ? <p role="alert" className="text-sm text-text-danger">{collectionError}</p> : null}
      {variant !== "review" ? <CreateButton query={query} matchesExisting={matchesExisting} kind="collection" disabled={disabled} onCreate={createCollection} /> : null}
    </section>
  );
}

function SelectedTag({ name, disabled, selection, onAdd, onRemove }: {
  name: string;
  disabled: boolean;
  selection?: Props["selection"];
  onAdd: () => void;
  onRemove: () => void;
}) {
  const partial = selection?.partialTagNames.includes(name) ?? false;
  const t = useTranslations("Organizer");
  return (
    <li className={`${PICK_CHIP} ${PICK_CHIP_SELECTED} pe-0.5`}>
      {partial ? (
        // oxlint-disable-next-line design-system/no-rebuilt-primitives -- the label half of a partial tag chip, not a button control
        <button type="button" className="inline-flex min-h-6 min-w-0 items-center gap-1 text-start disabled:opacity-60"
          aria-label={t("applyTagToAll", { name })} aria-pressed="mixed" disabled={disabled} onClick={onAdd}>
          <PlusIcon className="size-3.5 shrink-0" />
          <span className="max-w-40 truncate" dir="auto">{name}</span>
          <span className="text-text-secondary">{t("someItems")}</span>
        </button>
      ) : (
        <>
          <CheckIcon className="size-3.25" />
          <span className="max-w-40 truncate" dir="auto">{name}</span>
        </>
      )}
      {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- a 24px remove control inside a tag chip, smaller than any IconButton */}
      <button className={captureStyles["remove-tag"]}
        type="button" disabled={disabled} aria-label={t(selection ? "removeTagFromSelection" : "removeTag", { name })} onClick={onRemove}>
        <CloseIcon className="size-4" />
      </button>
    </li>
  );
}

type TagSectionProps = Pick<
  Props,
  | "selection"
  | "tagInputLabel"
  | "tagError"
  | "tagNames"
  | "tagInput"
  | "tagSuggestions"
  | "disabled"
  | "onTagInputChange"
  | "onAddTag"
  | "onRemoveTag"
> & {
  unusedTags: OrgNameSuggestion[];
  variant?: Props["variant"];
  browseControl?: ReactNode;
  onBrowse: (trigger: HTMLButtonElement) => void;
};

function TagSection({
  selection,
  tagInputLabel,
  tagError,
  tagNames,
  tagInput,
  tagSuggestions,
  unusedTags,
  disabled,
  onTagInputChange,
  onAddTag,
  onRemoveTag,
  onBrowse,
  variant,
  browseControl,
}: TagSectionProps) {
  const inputId = useId();
  const t = useTranslations("Organizer");
  const query = tagInput.trim();
  const selectedNames = variant === "review" && query ? tagNames.filter(name => name.toLowerCase().includes(query.toLowerCase())) : tagNames;
  const visible = compactChoices(unusedTags, tagInput, null, variant === "review" ? 24 : COMPACT_CHOICE_LIMIT);
  const suggestionsRef = useRef<HTMLUListElement>(null);
  const visibleCount = useSuggestionRows(suggestionsRef, visible.length + (variant === "review" ? selectedNames.length : 0), `${tagInput}:${tagNames.join("|")}`);
  const matchesExisting = tagSuggestions.some(
    (entry) => entry.name.toLowerCase() === query.toLowerCase(),
  );
  const canCreate = !!query && !tagSuggestions.some(entry => entry.name.toLowerCase().includes(query.toLowerCase())) && !tagNames.some(name => name.toLowerCase().includes(query.toLowerCase()));
  const createTag = () => {
    onAddTag(query);
    onTagInputChange("");
  };

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || event.metaKey || event.ctrlKey) {
      return;
    }
    event.preventDefault();
    if (!query || disabled) {
      return;
    }
    if (!tagNames.includes(query) || selection?.partialTagNames.includes(query)) {
      onAddTag(query);
    }
    onTagInputChange("");
  }

  return (
    <section className={captureStyles["org-section"]}>
      {variant !== "review" ? <SectionHeader
        inputId={inputId}
        label={t("tags")}
        kind="tag"
        browseLabel={t("browseTags")}
        showBrowse={tagSuggestions.length > 0}
        disabled={disabled}
        onBrowse={onBrowse}
        browseControl={browseControl}
      /> : null}
      <div className={captureStyles["org-search-wrap"]}>
        {variant === "review" ? <HashIcon className="size-4" /> : <PlusIcon className="size-4" />}
        <input
          autoComplete="off"
          className={captureStyles["org-search"]}
          disabled={disabled}
          id={inputId}
          aria-label={tagInputLabel}
          placeholder={variant === "review" ? t("findTag") : tagSuggestions.length > 0 ? t("findOrCreateTag") : t("tagName")}
          value={tagInput}
          onChange={(event) => onTagInputChange(event.target.value)}
          onKeyDown={onKeyDown}
        />
        {variant === "review" ? browseControl : null}
      </div>
      {variant !== "review" && tagNames.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5" aria-label={t("selectedTags")}>
          {tagNames.map((name) => (
            <SelectedTag key={name} name={name} disabled={disabled} selection={selection}
              onAdd={() => onAddTag(name)} onRemove={() => onRemoveTag(name)} />
          ))}
        </ul>
      ) : null}
      {selection && tagNames.length > 0 ? (
        // oxlint-disable-next-line design-system/no-rebuilt-primitives -- an underlined inline danger text link, not a button control
        <button type="button" className="min-h-7 self-start text-xs font-medium text-text-danger hover:underline disabled:opacity-60"
          disabled={disabled} onClick={selection.onRemoveAllTags}>{t("removeAllTags")}</button>
      ) : null}
      {variant === "review" || visible.length > 0 ? (
        <ul ref={suggestionsRef} className={`flex flex-wrap gap-1.5 overflow-hidden ${variant === "review" ? "h-[4.125rem] content-start items-start" : "max-h-[3.875rem]"}`} aria-label={variant === "review" ? t("tags") : t("existingTags")}>
          {variant === "review" && canCreate ? <li><CreateButton inline query={query} matchesExisting={false} kind="tag" disabled={disabled} onCreate={createTag} /></li> : <>
          {variant === "review" ? selectedNames.slice(0, visibleCount).map(name => <SelectedTag key={name} name={name} disabled={disabled} selection={selection} onAdd={() => onAddTag(name)} onRemove={() => onRemoveTag(name)} />) : null}
          {visible.slice(0, Math.max(0, visibleCount - (variant === "review" ? selectedNames.length : 0))).map((entry) => (
            <li key={entry.id}>
              {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- a capture picker chip (28px, text-xs) that no Button size draws */}
              <button
                className={`${PICK_CHIP} ${PICK_CHIP_OUTLINE}`}
                type="button"
                disabled={disabled}
                onClick={() => onAddTag(entry.name)}
              >
                <span className="truncate">{entry.name}</span>
              </button>
            </li>
          ))}
          </>}
        </ul>
      ) : null}
      {variant !== "review" ? <NoMatches
        query={query}
        totalCount={tagSuggestions.length}
        visibleCount={visible.length + tagNames.filter(name => name.toLowerCase().includes(query.toLowerCase())).length}
      >
        {t("noMatchingTags")}
      </NoMatches> : null}
      {tagError ? <p role="alert" className="text-sm text-text-danger">{tagError}</p> : null}
      {variant !== "review" ? <CreateButton query={query} matchesExisting={matchesExisting || tagNames.some((name) => name.toLowerCase() === query.toLowerCase())} kind="tag" disabled={disabled} onCreate={createTag} /> : null}
    </section>
  );
}

export function CaptureOrgPanel(props: Props) {
  const browserTrigger = useRef<HTMLElement | null>(null);
  const [browserKind, setBrowserKind] = useState<"collection" | "tag" | null>(
    null,
  );
  function browse(kind: "collection" | "tag", trigger: HTMLButtonElement) {
    browserTrigger.current = trigger;
    setBrowserKind(kind);
  }
  const unusedTags = useMemo(
    () =>
      props.tagSuggestions.filter(
        (entry) => !props.tagNames.includes(entry.name),
      ),
    [props.tagNames, props.tagSuggestions],
  );

  return (
    <div className={props.variant === "review" ? "library-review-organization grid min-w-0 gap-3" : "flex flex-col gap-4 py-1"}>
      <CollectionSection
        variant={props.variant}
        browseControl={props.collectionBrowseControl}
        selection={props.selection}
        collectionInputLabel={props.collectionInputLabel}
        collectionError={props.collectionError}
        collectionName={props.collectionName}
        collectionInput={props.collectionInput}
        collectionSuggestions={props.collectionSuggestions}
        disabled={props.disabled}
        onCollectionInputChange={props.onCollectionInputChange}
        onSetCollection={props.onSetCollection}
        onClearCollection={props.onClearCollection}
        onBrowse={trigger => browse("collection", trigger)}
      />
      <TagSection
        variant={props.variant}
        browseControl={props.tagBrowseControl}
        selection={props.selection}
        tagInputLabel={props.tagInputLabel}
        tagError={props.tagError}
        tagNames={props.tagNames}
        tagInput={props.tagInput}
        tagSuggestions={props.tagSuggestions}
        unusedTags={unusedTags}
        disabled={props.disabled}
        onTagInputChange={props.onTagInputChange}
        onAddTag={props.onAddTag}
        onRemoveTag={props.onRemoveTag}
        onBrowse={trigger => browse("tag", trigger)}
      />
      <BrowserSlot
        selection={props.selection}
        browserKind={browserKind}
        returnFocus={() => browserTrigger.current}
        collectionName={props.collectionName}
        tagNames={props.tagNames}
        collectionSuggestions={props.collectionSuggestions}
        unusedTags={props.selection ? props.tagSuggestions.filter(entry => !props.tagNames.includes(entry.name) || props.selection?.partialTagNames.includes(entry.name)) : unusedTags}
        disabled={props.disabled}
        onSetCollection={props.onSetCollection}
        onAddTag={props.onAddTag}
        onClose={() => setBrowserKind(null)}
      />
    </div>
  );
}
