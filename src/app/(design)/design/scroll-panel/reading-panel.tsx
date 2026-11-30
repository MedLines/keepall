"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ScrollPanel } from "@/components/ui/scroll-panel";
import { useTranslations } from "@/i18n/use-translations";

const CHAPTERS = 8;
const PARAGRAPHS = ["paragraphOne", "paragraphTwo", "paragraphThree"] as const;

/**
 * ScrollPanel's reason to exist, shown live: code holds the real viewport element, reads how far it has
 * scrolled and scrolls it back. Every chapter is invented.
 */
export function ReadingPanel() {
  const t = useTranslations("SiteDesign");
  const viewport = useRef<HTMLDivElement>(null);
  const [percent, setPercent] = useState(0);
  const measure = () => {
    const node = viewport.current;
    if (!node) return;
    const range = node.scrollHeight - node.clientHeight;
    setPercent(range > 0 ? Math.round((node.scrollTop / range) * 100) : 100);
  };
  return (
    <div className="flex h-80 w-full max-w-sm flex-col overflow-hidden rounded-panel border border-border-control bg-bg-canvas">
      <ScrollPanel
        className="flex min-h-0 flex-1 flex-col"
        viewportClassName="scroll-fade min-h-0 flex-1 overscroll-contain"
        contentClassName="flex flex-col gap-4 p-5"
        viewportRef={viewport}
        viewportProps={{ onScroll: measure, role: "region", "aria-label": t("scrollPanel.guideLabel") }}
      >
        {Array.from({ length: CHAPTERS }, (_, index) => (
          <section key={index} aria-label={t("scrollPanel.chapter", { number: index + 1 })}>
            <p className="text-sm font-semibold text-text-primary">{t("scrollPanel.chapter", { number: index + 1 })}</p>
            <p className="mt-1 text-sm leading-relaxed text-text-secondary">{t(`scrollPanel.${PARAGRAPHS[index % PARAGRAPHS.length]}`)}</p>
          </section>
        ))}
      </ScrollPanel>
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border-control px-4 py-2">
        <p aria-live="polite" className="text-xs text-text-secondary tabular-nums">{t("scrollPanel.progress", { percent })}</p>
        <Button size="sm" variant="ghost" onClick={() => viewport.current?.scrollTo({ top: 0, behavior: "smooth" })}>{t("scrollPanel.backToTop")}</Button>
      </div>
    </div>
  );
}
