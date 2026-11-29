"use client";

import { Fragment, useLayoutEffect, useRef, type ReactNode } from "react";
import { findSearchExcerpt, findQueryTextMatches, findTextMatches, parseSearchTerms, type SearchExcerpt } from "@/domain/search";
import type { Item } from "@/domain/item";
import { useTranslations } from "@/i18n/use-translations";

/**
 * Marks the parts of a text that match the current search query.
 *
 * @import import { SearchHighlight } from "@/app/search-highlight";
 */
export function SearchHighlight({ text, query = "" }: { text: string; query?: string }) {
  const ranges = findQueryTextMatches(text, query);
  if (!ranges.length) return text;
  return <>{ranges.map((range, index) => (
    <Fragment key={range.start}>
      {text.slice(index ? ranges[index - 1].end : 0, range.start)}
      <mark className="search-highlight">{text.slice(range.start, range.end)}</mark>
    </Fragment>
  ))}{text.slice(ranges[ranges.length - 1].end)}</>;
}

function hasVisibleQueryMatches(content: HTMLElement, query: string): boolean {
  const visibleMatches = Array.from(content.querySelectorAll("mark.search-highlight")).filter(mark => {
    const rects = Array.from(mark.getClientRects());
    if (!rects.length || !rects.some(rect => rect.width && rect.height)) return false;
    for (let parent = mark.parentElement; parent && parent !== content; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      const bounds = parent.getBoundingClientRect();
      const clipsX = style.overflowX !== "visible";
      const clipsY = style.overflowY !== "visible";
      if (rects.some(rect => (clipsX && (rect.left < bounds.left - 1 || rect.right > bounds.right + 1)) ||
          (clipsY && (rect.top < bounds.top - 1 || rect.bottom > bounds.bottom + 1)))) return false;
    }
    return true;
  });
  const terms = parseSearchTerms(query);
  return terms.length > 0 && terms.every(term => visibleMatches.some(mark => findTextMatches(mark.textContent ?? "", term, 1).length > 0));
}

export function SearchResult({ item, query = "", tagNames = [], excerpt, children }: {
  item: Item;
  query?: string;
  tagNames?: readonly string[];
  excerpt?: SearchExcerpt;
  children: ReactNode;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const excerptRef = useRef<HTMLParagraphElement>(null);
  const t = useTranslations("SearchExcerpt");
  const match = excerpt ?? findSearchExcerpt(item, query, tagNames);

  useLayoutEffect(() => {
    const content = contentRef.current;
    const excerpt = excerptRef.current;
    if (!content || !excerpt) return;
    // Size-dependent presentation only; update before paint without a second React render.
    const measure = () => { excerpt.hidden = match?.source !== "file-contents" && hasVisibleQueryMatches(content, query); };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, [children, query, match?.text, match?.source]);

  return <>
    <div ref={contentRef} className="min-w-0">{children}</div>
    {match ? <p ref={excerptRef} className="search-excerpt mt-2 break-words text-sm leading-6 text-text-secondary wrap-anywhere">
      <span className="font-medium">{t("prefix", { source: t(`sources.${match.source}`) })}</span>
      <SearchHighlight text={match.text} query={query} />
    </p> : null}
  </>;
}
