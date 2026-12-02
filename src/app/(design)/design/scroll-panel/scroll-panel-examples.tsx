"use client";

import { ScrollPanel } from "@/components/ui/primitives/scroll-panel";
import { useTranslations } from "@/i18n/use-translations";
import { NoteContent } from "@/app/note-content";
import { useDesignTranslations } from "@/i18n/design";

/** Quick Preview's note body (library-quick-preview.tsx), in a dialog-height frame. */
export function PreviewNote() {
  const site = useDesignTranslations();
  return (
    <div className="library-preview-surface h-80 w-full max-w-120 overflow-hidden rounded-panel border border-border-control bg-bg-card">
      <ScrollPanel className="h-full min-h-0" viewportClassName="scroll-fade overscroll-contain px-4" contentClassName="!flex min-h-full" viewportProps={{ tabIndex: 0 }}>
        <NoteContent className="library-preview-document mx-auto w-full max-w-prose shrink-0 py-4" content={site("samples.markdown")} format="markdown" />
      </ScrollPanel>
    </div>
  );
}

/**
 * Quick Preview's caption under an image (library-quick-preview.tsx): a flex column where the image takes the
 * space and the caption panel shrinks to at most 35% and scrolls. The image is a stand-in surface.
 */
export function PreviewCaption() {
  const t = useTranslations("QuickPreview");
  const site = useDesignTranslations();
  return (
    <div className="library-preview-surface flex h-80 w-full max-w-120 flex-col gap-4 overflow-hidden rounded-panel border border-border-control bg-bg-card px-4 py-4">
      <div aria-hidden="true" className="min-h-0 flex-1 rounded-input bg-bg-media" />
      <ScrollPanel className="flex min-h-0 max-h-[35%] shrink flex-col" viewportClassName="scroll-fade min-h-0 flex-1 overscroll-contain"
        viewportProps={{ tabIndex: 0, role: "region", "aria-label": t("imageNotes") }}>
        <NoteContent className="library-preview-document mx-auto max-w-prose" content={site("samples.caption")} format="plain" />
      </ScrollPanel>
    </div>
  );
}

/** A PDF page zoomed past the viewer (pdf-page.tsx): one ScrollPanel scrolling both ways. The page is a stand-in sheet. */
export function PdfPage() {
  const site = useDesignTranslations();
  return (
    <div className="h-80 w-full max-w-120">
      <ScrollPanel orientation="both" className="max-h-full max-w-full rounded-input border border-border-control bg-bg-raised">
        <div className="m-4 h-192 w-144 bg-bg-paper p-12 text-sm text-text-on-paper">
          <p className="font-semibold">{site("scrollPanel.pageLabel", { number: 3 })}</p>
          <p className="mt-4 whitespace-pre-line leading-relaxed">{site("samples.note")}</p>
        </div>
      </ScrollPanel>
    </div>
  );
}

/** A horizontal-only ScrollPanel, which no screen uses yet. */
export function HorizontalPanel() {
  const site = useDesignTranslations();
  return (
    <div className="h-24 w-full max-w-72 overflow-hidden rounded-panel border border-border-control bg-bg-canvas">
      <ScrollPanel orientation="horizontal" className="h-full" contentClassName="w-max p-4 text-sm text-text-primary">{site("samples.caption")}</ScrollPanel>
    </div>
  );
}
