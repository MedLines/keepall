"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { LibraryViewState } from "@/domain/library-view";
import { openBulkImportDialog, openCaptureDialog } from "./capture-events";
import { LibraryFolderArtwork } from "./library-collections";
import { SearchIcon, DeleteIcon } from "@/components/ui/primitives/icons";
import "./library-empty-state.css";
import { Button } from "@/components/ui/primitives/button";
import { Tooltip } from "@/components/ui/primitives/tooltip";
import { useTranslations } from "@/i18n/use-translations";
import { useSitePath } from "./use-site-path";
import { isolate } from "@/i18n/bidi";
import { trackEvent } from "./product-analytics";
import { BookmarksImport } from "./bookmarks-import";

export type LibraryEmptyStateKind = "library" | "collection" | "unsorted" | "trash" | "filtered" | "first-save";

export function getEmptyStateKind(view: LibraryViewState, hasActiveSearch: boolean, activeLibraryCount: number): LibraryEmptyStateKind {
  if (hasActiveSearch || view.type !== null || view.tag !== null) return "filtered";
  if (view.trash) return "trash";
  if (view.unsorted) return "unsorted";
  if (view.collection !== null) return "collection";
  return activeLibraryCount === 0 ? "first-save" : "library";
}

export function entireLibrarySearch(view: LibraryViewState): Partial<LibraryViewState> | null {
  if (view.trash || view.collections || view.tags || !view.q.trim() || !(view.collection || view.unsorted || view.tag || view.type)) return null;
  return { q: view.q, collection: null, unsorted: false, tag: null, type: null, item: null, slide: 0 };
}

type Props = {
  kind: LibraryEmptyStateKind;
  message: string;
  query?: string;
  scope?: string;
  onClearFilters: () => void;
  onSearchEntireLibrary?: () => void;
  /** The first-save state's quick tries: sample items, added by the library. */
  samples?: { onTry: () => void; busy: boolean; error: string | null };
};

type Samples = NonNullable<Props["samples"]>;

/** Quick ways for a new visitor to see Keepall with something in it: sample items or their own bookmarks. */
function FirstSaveTries({ samples }: { samples: Samples | undefined }) {
  const t = useTranslations("SampleItems");
  const [bookmarksBusy, setBookmarksBusy] = useState(false);
  return <>
    <div className="library-empty-tries">
      {samples ? <Button disabled={samples.busy || bookmarksBusy} onClick={samples.onTry}>{samples.busy ? t("adding") : t("tryButton")}</Button> : null}
      <BookmarksImport label={t("importBookmarks")} disabled={samples?.busy} onBusyChange={setBookmarksBusy} />
    </div>
    <p className="library-empty-hint text-text-secondary">{t("bookmarksHint")}</p>
    {samples?.error ? <p className="library-empty-hint text-text-danger" role="alert">{samples.error}</p> : null}
  </>;
}

export function LibraryEmptyState({ kind, message, query, scope, onClearFilters, onSearchEntireLibrary, samples }: Props) {
  const t = useTranslations("LibraryEmptyState");

  const sitePath = useSitePath();
  const firstSave = kind === "first-save";
  useEffect(() => {
    if (firstSave) trackEvent("first_save_prompt_viewed");
  }, [firstSave]);
  const canSave = firstSave || kind === "library" || kind === "collection" || kind === "unsorted";
  const description = t(firstSave ? "firstSave" : kind);
  const title = firstSave ? t("firstSaveTitle") : query?.trim() ? t("noResults", { query: isolate(query.trim()) }) : message;
  return (
    <section className="library-empty-state">
      {canSave ? (
        <div className="library-empty-illustration" aria-hidden="true">
          <LibraryFolderArtwork previews={[]} itemTypes={[]} emptyState />
        </div>
      ) : (
        <div className="library-empty-symbol text-text-secondary" aria-hidden="true">
          {kind === "trash" ? <DeleteIcon className="size-5" /> : <SearchIcon className="size-5" />}
        </div>
      )}
      <h2 className="library-empty-title text-text-primary">{title}</h2>
      {query?.trim() && scope ? <p className="library-empty-scope text-text-secondary">{t("searching", { scope })}</p> : null}
      <p className="library-empty-description text-text-secondary">{description}</p>
      <div className="library-empty-actions">
        {canSave ? <Button variant="primary" className="library-empty-action" onClick={openCaptureDialog}>{firstSave ? t("saveFirstItem") : t("saveItem")}</Button> : null}
        {firstSave ? <Tooltip content={t("importTooltip")}><Button className="library-empty-action" onClick={openBulkImportDialog}>{t("importItems")}</Button></Tooltip> : null}
        {kind === "filtered" ? <>
          {onSearchEntireLibrary ? <Button variant="primary" className="library-empty-action" onClick={onSearchEntireLibrary}>{t("searchEverywhere")}</Button> : null}
          <Button className="library-empty-action" onClick={onClearFilters}>{t("clearFilters")}</Button>
        </> : null}
      </div>
      {firstSave ? <><FirstSaveTries samples={samples} /><div className="mt-3 flex max-w-full flex-wrap items-center justify-center gap-x-4 text-xs text-text-secondary">
        <Link className="inline-flex min-h-10 items-center underline underline-offset-4" href="/settings#backup-heading">{t("importBackup")}</Link>
        <Link className="inline-flex min-h-10 items-center underline underline-offset-4" href={sitePath("/help/getting-started")}>{t("gettingStarted")}</Link>
      </div></> : null}
    </section>
  );
}
