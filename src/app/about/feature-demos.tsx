"use client";

import Image from "next/image";
import { TooltipPrimitive } from "@/components/ui/tooltip";
import { ScrollPanel } from "@/components/ui/scroll-panel";
import { useCallback, useMemo, useState } from "react";
import type { SavedArticle } from "@/domain/article";
import { ArticleContent } from "../article-content";
import { PaletteSwatch } from "../image-tool-results";
import { VideoPlayer } from "../video-player";
import { DemoNoteEditor } from "./demo-note-editor";
import { NoteContent } from "../note-content";
import { NoteFormatControl } from "../note-format-control";
import { PdfIcon, CopyIcon, CheckIcon, LogoIcon } from "@/components/ui/icons";
import { SamplePdf } from "./bento-pdf-demo";
import { useTranslations } from "@/i18n/use-translations";
import { useDemoSamples, type AboutDemoSamples } from "./content";
import "./feature-demos.css";

export { PreviewDemo } from "./bento-preview-demo";
export { ImportDemo } from "./bento-import-demo";

function sampleArticle({ title, summary, paragraph }: AboutDemoSamples["article"]): SavedArticle {
  return {
    title, sourceUrl: "https://sunday-studio.example/reading-room", capturedAt: 0,
    text: summary,
    content: [
      { tag: "h2", children: [{ text: title }] },
      { tag: "p", children: [{ text: paragraph }] },
    ],
  };
}

function useDemoPortal() {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const ref = useCallback((node: HTMLDivElement | null) => {
    if (node) setContainer(node.closest<HTMLElement>(".ka-about"));
  }, []);
  return [container, ref] as const;
}

export function ReadingDemo() {
  const t = useTranslations("AboutFeatureDemos");
  const { article } = useDemoSamples();
  const saved = useMemo(() => sampleArticle(article), [article]);
  return <div className="kd-demo kd-reading" data-feature-demo="reading">
    <div className="kd-reading-content">
      <ScrollPanel className="kd-article-scroll" viewportProps={{ tabIndex: 0, "aria-label": t("articleLabel") }}>
        <Image className="kd-reading-photo" src="/marketing/reading-corner.webp" width={720} height={480} alt={t("readingPhotoAlt")} sizes="(max-width: 700px) 90vw, 500px" />
        <div className="kd-article-copy"><span className="kd-source-label">{t("articleSource")}</span><ArticleContent article={saved} /></div>
      </ScrollPanel>
    </div>
    <div className="kd-reading-actions"><span><CheckIcon /> {t("availableOffline")}</span><span>{t("sampleArticle")}</span></div>
  </div>;
}

const SAMPLE_PDF_NAME = "field-notes.pdf";

export function PdfDemo() {
  const t = useTranslations("AboutFeatureDemos");
  const [portalContainer, attachDemo] = useDemoPortal();
  return <div className="kd-demo kd-document" ref={attachDemo} data-feature-demo="pdf">
    <div className="kd-document-viewer"><SamplePdf portalContainer={portalContainer} /></div>
    <div className="kd-reading-actions"><span><PdfIcon /> {SAMPLE_PDF_NAME}</span><span>{t("pageCount", { count: 2 })}</span></div>
  </div>;
}

export function NotesDemo() {
  const t = useTranslations("AboutFeatureDemos");
  const { note } = useDemoSamples();
  const [editing, setEditing] = useState(false);
  const [format, setFormat] = useState<"plain" | "markdown">("markdown");
  const [content, setContent] = useState(note);
  return <div className="kd-demo kd-notes" data-feature-demo="notes">
    {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button */}
    <div className="kd-note-heading"><NoteFormatControl format={format} onChange={value => { setFormat(value); setEditing(false); }} /><button type="button" className="ui-control kd-button" onClick={() => setEditing(value => !value)}>{editing ? t("preview") : t("edit")}</button></div>
    {editing ? <DemoNoteEditor content={content} label={t("editNoteLabel")} onChange={setContent} />
      : <ScrollPanel className="kd-note-body" viewportProps={{ tabIndex: 0, "aria-label": t("noteLabel") }}><NoteContent content={content} format={format} allowLocalImages={false} /></ScrollPanel>}
  </div>;
}

const sampleText = "READING NOTES\nMake room to think.\nLeave the afternoon open.";
// Exact authored logo fills, converted from icon.svg.
const sampleColors = ["#FFF4F5", "#FFB0BC", "#FF4A6B"];

export function ImageToolsDemo() {
  const t = useTranslations("AboutFeatureDemos");
  const [portalContainer, attachDemo] = useDemoPortal();
  const [copied, setCopied] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  async function copy(value: string, key: string) {
    try { await navigator.clipboard.writeText(value); setCopied(key); setStatus(key === "ocr" ? t("textCopied") : t("colorCopied", { color: value })); }
    catch { setCopied(null); setStatus(t("copyManually", { value })); }
  }
  return <div className="kd-demo kd-image-tools" ref={attachDemo} data-feature-demo="image-tools">
    <div className="kd-image-workspace">
      <div className="kd-image-example kd-ocr-demo">
        <h4 className="kd-image-heading">{t("imageTextTitle")}</h4>
        <div className="kd-ocr-body">
          <Image className="kd-ocr-source" src="/marketing/demos/reading-notes.svg" width={400} height={440} alt={t("readingNotesAlt")} unoptimized />
          <p className="kd-extracted-text" role="region" aria-label={t("extractedText", { index: 1 })}>{sampleText}</p>
        </div>
        {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button */}
        <button className="ui-control kd-button" type="button" onClick={() => void copy(sampleText, "ocr")}><CopyIcon />{copied === "ocr" ? t("copied") : t("copyText")}</button>
      </div>
      <div className="kd-image-example kd-palette-result">
        <h4 className="kd-image-heading">{t("paletteTitle")}</h4>
        <div className="kd-palette-inset">
          <div className="kd-palette-source" role="img" aria-label={t("logoLabel")}><LogoIcon className="kd-palette-logo" /></div>
          <TooltipPrimitive.Provider delay={250}><ul className="kd-swatches" aria-label={t("logoColors")}>{sampleColors.map(hex => <li key={hex}><PaletteSwatch hex={hex} copied={copied === hex} onCopy={() => void copy(hex, hex)} allowLibrarySearch={false} portalContainer={portalContainer} /></li>)}</ul></TooltipPrimitive.Provider>
        </div>
      </div>
    </div>
    <span className="kd-live" role="status">{status}</span>
  </div>;
}

export function VideoDemo() {
  const t = useTranslations("AboutFeatureDemos");
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  return <div className="kd-demo kd-video" data-feature-demo="video">
    <div className="kd-video-player"><VideoPlayer key={attempt} src="/marketing/demos/abstract-silk.mp4" poster="/marketing/demos/abstract-silk-poster.webp" title={t("videoTitle")} onError={() => setError(true)} /></div>
    {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button */}
    {error && <p className="kd-video-error" role="alert">{t("videoUnavailable")} <button className="ui-control kd-button" type="button" onClick={() => { setError(false); setAttempt(value => value + 1); }}>{t("retryVideo")}</button></p>}
  </div>;
}
