"use client";

import { useId, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Item } from "@/domain/item";
import { findSearchExcerpt, matchesSearchQuery } from "@/domain/search";
import { ItemTypeBadge } from "../item-type-icon";
import { NoteContent } from "../note-content";
import { SearchHighlight, SearchResult } from "../search-highlight";
import { ArrowLeftIcon, CloseIcon, SearchIcon } from "@/components/ui/icons";
import { useTranslations } from "@/i18n/use-translations";
import { useDemoSamples, type AboutDemoSamples } from "./content";
import "./search-demo.css";

const base = { tagIds: [], collectionIds: [], createdAt: 0, updatedAt: 0 };

function searchSamples({ project, layout, colors }: AboutDemoSamples["search"]): { item: Item; text: string }[] {
  return [
    { item: { ...base, id: "demo-project", type: "note", title: project.title, format: "markdown", content: project.content }, text: "" },
    { item: { ...base, id: "demo-layout", type: "document", format: "pdf", title: layout.title, sourceFileName: layout.sourceFileName, assetId: "demo-layout", noteContent: layout.noteContent }, text: layout.text },
    { item: { ...base, id: "demo-colors", type: "document", format: "text", title: colors.title, sourceFileName: colors.sourceFileName, assetId: "demo-colors", noteContent: colors.noteContent }, text: colors.text },
  ];
}

export function SearchDemo() {
  const t = useTranslations("AboutSearchDemo");
  const { search } = useDemoSamples();
  const samples = useMemo(() => searchSamples(search), [search]);
  const id = useId();
  const [query, setQuery] = useState(search.query);
  const [opened, setOpened] = useState<string | null>(null);
  const reducedMotion = useReducedMotion();
  const results = samples.filter(({ item, text }) => matchesSearchQuery(item, query, [], text));
  const selected = samples.find(({ item }) => item.id === opened);

  return <section className="ka-search-demo" aria-label={t("label")}>
    <div className="ka-search-demo-top"><span>{t("title")}</span><span>{t("sampleLibrary")}</span></div>
    <div className="ka-search-demo-field">
      <SearchIcon />
      <label className="sr-only" htmlFor={id}>{t("fieldLabel")}</label>
      <input id={id} type="search" value={query} maxLength={120} placeholder={t("placeholder")} onChange={event => { setQuery(event.target.value); setOpened(null); }} />
      {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button */}
      {query && <button type="button" aria-label={t("clear")} onClick={() => { setQuery(""); setOpened(null); }}><CloseIcon /></button>}
    </div>
    {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button */}
    <div className="ka-search-demo-suggestions" aria-label={t("suggestions")}>{search.suggestions.map(term => <button type="button" key={term} aria-pressed={query === term} onClick={() => { setQuery(term); setOpened(null); }}>{term}</button>)}</div>
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={opened ?? "results"} className="ka-search-demo-body" role="region" aria-label={selected ? t("previewRegion") : t("resultsRegion")} tabIndex={0} initial={reducedMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reducedMotion ? undefined : { opacity: 0 }} transition={{ duration: reducedMotion ? 0 : .16 }}>
        {selected ? <div className="ka-search-demo-preview">
          {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button */}
          <button type="button" className="ka-search-demo-back" onClick={() => setOpened(null)}><ArrowLeftIcon />{t("backToResults")}</button>
          <h4>{selected.item.title}</h4>
          <NoteContent content={selected.item.type === "note" ? selected.item.content : selected.text} format={selected.item.type === "note" ? "markdown" : "plain"} allowLocalImages={false} />
        </div> : <>
          <p className="ka-search-demo-count" role="status">{t("resultCount", { count: results.length })}</p>
          <ul className="ka-search-demo-results">{results.map(({ item, text }) => <li key={item.id}>
            <SearchResult item={item} query={query} excerpt={findSearchExcerpt(item, query, [], text)}>
              {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button */}
              <button type="button" className="ka-search-demo-open" onClick={() => setOpened(item.id)} aria-label={t("preview", { title: item.title })}><ItemTypeBadge item={item} variant="list" /><span><SearchHighlight text={item.title} query={query} /></span></button>
            </SearchResult>
          </li>)}</ul>
          {!results.length && <p className="ka-search-demo-empty">{t("noMatches")}</p>}
        </>}
      </motion.div>
    </AnimatePresence>
  </section>;
}
