"use client";

import { useState } from "react";
import { ScrollArea } from "@/components/ui/primitives/scroll-area";
import { useTranslations } from "@/i18n/use-translations";
import { CaptureOrgPanel } from "@/app/capture-org-panel";
import { NoteContent } from "@/app/note-content";
import { useDesignTranslations } from "@/i18n/design";

/** The note editor's preview (note-editor.tsx): a fixed-height ScrollArea with scroll-fade around the rendered note. */
export function NotePreview({ short = false }: { short?: boolean }) {
  const t = useTranslations("NoteEditorForm");
  const site = useDesignTranslations();
  return (
    <div className="w-full max-w-120">
      <ScrollArea role="region" aria-label={t("preview")} className="h-64 min-h-40 rounded-input border border-border-control bg-bg-control" viewportClassName="scroll-fade">
        <div className="p-4"><NoteContent content={site(short ? "samples.shortNote" : "samples.markdown")} format="markdown" /></div>
      </ScrollArea>
    </div>
  );
}

const COLLECTIONS = ["collectionOne", "collectionTwo", "collectionThree"] as const;

/**
 * The real organizing panel in its review variant (capture-org-panel.tsx), as Unsorted review shows it: the
 * collection choices sit in one row inside a horizontal ScrollArea.
 */
export function ReviewChoices() {
  const t = useTranslations("Review");
  const site = useDesignTranslations();
  const [collection, setCollection] = useState<string | null>(null);
  const [collectionInput, setCollectionInput] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([site("samples.tagOne")]);
  const names = [...COLLECTIONS.map((key) => site(`samples.${key}`)), site("samples.collectionOne"), site("samples.collectionTwo")];
  const suggestions = names.map((name, index) => ({ id: `${index}`, name: index > 2 ? `${name} ${index - 1}` : name }));
  return (
    <div className="w-full max-w-80">
      <CaptureOrgPanel variant="review" disabled={false}
        collectionName={collection} collectionInput={collectionInput} collectionSuggestions={suggestions}
        tagNames={tags} tagInput={tagInput} tagSuggestions={[{ id: "coast", name: site("samples.tagOne") }, { id: "weekend", name: site("samples.tagTwo") }]}
        collectionInputLabel={t("reviewCollection")} tagInputLabel={t("reviewTags")}
        onCollectionInputChange={setCollectionInput} onSetCollection={setCollection} onClearCollection={() => setCollection(null)}
        onTagInputChange={setTagInput} onAddTag={(name) => setTags((current) => [...new Set([...current, name])])}
        onRemoveTag={(name) => setTags((current) => current.filter((entry) => entry !== name))} />
    </div>
  );
}

/** A ScrollArea scrolling both ways, which no screen uses yet. */
export function BothDirections() {
  const site = useDesignTranslations();
  return (
    <div className="h-48 w-full max-w-72 overflow-hidden rounded-panel border border-border-control bg-bg-canvas">
      <ScrollArea orientation="both" className="h-full">
        <p className="w-160 whitespace-pre-line p-4 text-sm text-text-primary">{site("samples.note")}{"\n"}{site("samples.note")}</p>
      </ScrollArea>
    </div>
  );
}
