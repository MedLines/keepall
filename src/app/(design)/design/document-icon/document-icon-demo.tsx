"use client";

import { DocumentIcon } from "@/components/ui/primitives/document-icon";
import type { DocumentFormat, DocumentItem } from "@/domain/document";
import { useTranslations } from "@/i18n/use-translations";
import { CardNote } from "@/app/library-card-details";
import { LibraryReadingCard } from "@/app/library-reading-card";
import { useDesignTranslations } from "@/i18n/design";

const noop = () => {};
// A fixed date keeps the server and the browser rendering the same "Edited …" line.
const EDITED = Date.UTC(2026, 9, 14, 12);

/**
 * A text or Markdown document's library card: the real LibraryReadingCard, which library-document-card.tsx
 * renders for them, with its type badge (DocumentIcon at 16px) and, with no text, the empty state (32px). The
 * card is drawn, not used: its open target leads into the app. Every value is invented.
 */
export function DocumentCardDemo({ format, empty = false }: { format: Exclude<DocumentFormat, "pdf">; empty?: boolean }) {
  const t = useDesignTranslations();
  const item: DocumentItem = {
    id: `design-${format}${empty ? "-empty" : ""}`, type: "document", format, title: format === "markdown" ? t("documentIcon.markdownTitle") : t("documentIcon.textTitle"),
    sourceFileName: format === "markdown" ? t("documentIcon.markdownFile") : t("documentIcon.textFile"), assetId: `design-${format}${empty ? "-empty" : ""}-asset`,
    noteContent: "", tagIds: [], collectionIds: [], createdAt: EDITED, updatedAt: EDITED,
  };
  const text = empty ? "" : format === "markdown" ? t("documentIcon.markdownText") : t("documentIcon.textText");
  return (
    <div inert className="library-card w-64 max-w-full rounded-card px-2 pb-2 pt-2 text-start">
      <LibraryReadingCard item={item} text={text} query="" pinned={false} onOpen={noop} />
    </div>
  );
}

/**
 * A PDF card whose first page couldn't be drawn, as pdf-card-thumbnail.tsx shows it (DocumentIcon at 32px on
 * paper). The real thumbnail reads the library, which the design site never opens, so this is its markup.
 */
export function PdfUnavailableDemo() {
  const t = useTranslations("PdfCardThumbnail");
  return (
    <div className="library-card w-64 max-w-full rounded-card p-2">
      <div className="media-outline media-squircle-inset w-full overflow-hidden bg-white">
        <div className="flex aspect-16/10 flex-col items-center justify-center gap-3 text-text-on-paper">
          <DocumentIcon format="pdf" className="size-8" /><span className="text-sm">{t("unavailable")}</span>
        </div>
      </div>
    </div>
  );
}

/** A Markdown note attached to a card: the real CardNote (library-card-details.tsx), read-only. */
export function MarkdownNoteDemo() {
  const t = useDesignTranslations();
  return (
    <div className="w-64 max-w-full text-start">
      <CardNote content={t("documentIcon.noteText")} format="markdown" title={t("documentIcon.textTitle")} onOpen={noop} readOnly />
    </div>
  );
}
