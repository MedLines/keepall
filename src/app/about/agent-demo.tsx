"use client";

import Image from "next/image";
import { useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CheckIcon, ImagesIcon, SearchIcon } from "@/components/ui/icons";
import { srOnly } from "@/i18n/rich-tags";
import { useTranslations } from "@/i18n/use-translations";
import { useDemoSamples } from "./content";
import "./agent-demo.css";

const SUGGESTIONS = [
  { id: "article", src: "/marketing/reading-corner.webp" },
  { id: "notes", src: "/marketing/demos/reading-notes.svg" },
  { id: "pdf", src: "/marketing/demos/field-notes.svg" },
] as const;

const SEARCH_TOOL = "search_items";
const VIEW_IMAGES_TOOL = "view_images";
const bold = (chunks: ReactNode) => <strong>{chunks}</strong>;

/**
 * A sample agent session and the review it leads to. Nothing here touches the visitor's library: the conversation
 * is fixed, and the review only changes this component's state.
 */
export function AgentDemo() {
  const t = useTranslations("AboutAgentDemo");
  const { agentSuggestions } = useDemoSamples();
  const suggestions = useMemo(() => SUGGESTIONS.map(({ id, src }) => ({ id, src, ...agentSuggestions[id] })), [agentSuggestions]);
  const collection = t("collectionName");
  const reducedMotion = useReducedMotion();
  const [skipped, setSkipped] = useState<string[]>([]);
  const [applied, setApplied] = useState(false);
  const accepted = suggestions.filter(({ id }) => !skipped.includes(id));
  const toggle = (id: string) => setSkipped(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]);
  const fade = { initial: reducedMotion ? false : { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: reducedMotion ? undefined : { opacity: 0 }, transition: { duration: reducedMotion ? 0 : .16 } } as const;

  return <section className="ka-agent-demo" aria-label={t("label")} data-feature-demo="agent">
    <ol className="ka-agent-demo-log" aria-label={t("conversation")}>
      <li className="ka-agent-demo-you">{t.rich("request", { sr: srOnly })}</li>
      <li className="ka-agent-demo-tool"><SearchIcon /><span>{t.rich("searchCall", { tool: SEARCH_TOOL, code: (chunks) => <code>{chunks}</code> })}</span><span className="ka-agent-demo-meta">{t("resultCount", { count: 3 })}</span></li>
      <li className="ka-agent-demo-tool"><ImagesIcon /><span><code>{VIEW_IMAGES_TOOL}</code></span><span className="ka-agent-demo-meta">{t("imageCount", { count: 3 })}</span></li>
      <li className="ka-agent-demo-agent">{t.rich("reply", { sr: srOnly, b: bold, collection })}</li>
    </ol>

    <div className="ka-agent-demo-review" role="region" aria-label={t("reviewRegion")}>
      <div className="ka-agent-demo-review-top"><span>{t("reviewTitle")}</span><span>{t("sampleLibrary")}</span></div>
      <AnimatePresence mode="wait" initial={false}>
        {applied ? <motion.div key="applied" className="ka-agent-demo-done" {...fade}>
          <div className="ka-agent-demo-collection">
            <span className="ka-agent-demo-stack">{accepted.map(item => <Image key={item.id} className="ka-agent-demo-thumb" src={item.src} width={96} height={96} alt="" unoptimized={item.src.endsWith(".svg")} />)}</span>
            <span className="ka-agent-demo-copy"><span className="ka-agent-demo-title">{collection}</span><span className="ka-agent-demo-change">{t("newCollection", { count: accepted.length })}</span></span>
          </div>
          <p role="status"><CheckIcon />{t("applied")}</p>
          {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button */}
          <button type="button" className="ka-agent-demo-action" onClick={() => setApplied(false)}>{t("undo")}</button>
        </motion.div> : <motion.div key="review" {...fade}>
          <ul className="ka-agent-demo-items">{suggestions.map(item => {
            const isAccepted = !skipped.includes(item.id);
            return <li key={item.id} data-skipped={!isAccepted || undefined}>
              <Image className="ka-agent-demo-thumb" src={item.src} width={96} height={96} alt={item.alt} unoptimized={item.src.endsWith(".svg")} />
              <span className="ka-agent-demo-copy"><span className="ka-agent-demo-title">{item.title}</span><span className="ka-agent-demo-change">{t("change", { accepted: String(isAccepted), collection, kind: item.kind })}</span></span>
              {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button */}
              <button type="button" className="ka-agent-demo-toggle" aria-pressed={isAccepted} aria-label={t("toggleLabel", { accepted: String(isAccepted), title: item.title })} onClick={() => toggle(item.id)}>{t("toggle", { accepted: String(isAccepted) })}</button>
            </li>;
          })}</ul>
          {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button */}
          <button type="button" className="ka-agent-demo-action ka-agent-demo-apply" disabled={!accepted.length} onClick={() => setApplied(true)}>
            {t("apply", { count: accepted.length })}
          </button>
        </motion.div>}
      </AnimatePresence>
    </div>
  </section>;
}
