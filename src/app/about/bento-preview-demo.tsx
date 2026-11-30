"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import type { NoteItem } from "@/domain/note";
import type { ImageItem } from "@/domain/image";
import { EMPTY_LINK_PREVIEW, type LinkItem } from "@/domain/link";
import { LibraryCardContent } from "../library-card-content";
import { ItemTypeBadge } from "../item-type-icon";
import { NoteContent } from "../note-content";
import { useTranslations } from "@/i18n/use-translations";
import { ArrowLeftIcon, ArrowRightIcon, ExternalLinkIcon } from "@/components/ui/icons";
import { useDemoSamples, type AboutDemoSamples } from "./content";

const common = { tagIds: [], collectionIds: [], createdAt: 1791453600000, updatedAt: 1791453600000 };
type Sample = { item: ImageItem | NoteItem | LinkItem; image?: string; alt?: string };

function previewSamples({ image, note, books, architecture, ideas }: AboutDemoSamples["preview"]): Sample[] {
  const previewImage: ImageItem = { ...common, id: "demo-preview-image", type: "image", title: image.title, sourceFileName: "keepall-coast.webp", assetIds: [], sourceUrl: "", caption: "" };
  const previewNote: NoteItem = { ...common, id: "demo-preview-note", type: "note", title: note.title, content: note.content, format: "markdown" };
  const booksLink: LinkItem = { ...common, ...EMPTY_LINK_PREVIEW, id: "demo-preview-books", type: "link", title: "Project Gutenberg", url: "https://www.gutenberg.org/", previewStatus: "ready", previewDescription: books.description, previewAssetId: "demo-books" };
  const ideasLink: LinkItem = { ...common, ...EMPTY_LINK_PREVIEW, id: "demo-preview-ideas", type: "link", title: "Are.na", url: "https://www.are.na/", previewStatus: "ready", previewDescription: ideas.description, previewAssetId: "demo-ideas" };
  return [
    { item: previewImage, image: "keepall-coast.webp", alt: image.alt },
    { item: previewNote },
    { item: booksLink, image: "reading-corner.webp", alt: books.alt },
    { item: { ...previewImage, id: "demo-preview-architecture", title: architecture.title, sourceFileName: "architecture.webp" }, image: "architecture.webp", alt: architecture.alt },
    { item: ideasLink, image: "workflow-canvas.svg", alt: ideas.alt },
  ];
}

function PreviewImage({ sample }: { sample: Sample }) {
  return <Image className="kd-preview-photo" src={`/marketing/${sample.image}`} width={480} height={320} alt={sample.alt!} sizes="(max-width: 700px) 80vw, 300px" unoptimized={sample.image?.endsWith(".svg")} />;
}

function SampleCard({ sample, onOpen }: { sample: Sample; onOpen: () => void }) {
  const t = useTranslations("AboutPreviewDemo");
  return <div className="library-card kd-sample-card">
    {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button */}
    {sample.image && <div className="library-card-media"><button type="button" className="kd-preview-media-open" aria-label={t("preview", { title: sample.item.title })} onClick={onOpen}><PreviewImage sample={sample} /></button><ItemTypeBadge item={sample.item} /></div>}
    <div className={`library-card-footer ${sample.image ? "library-card-footer-with-media" : "kd-preview-note-card"}`}><LibraryCardContent item={sample.item} onOpen={onOpen} /></div>
  </div>;
}

export function PreviewDemo() {
  const t = useTranslations("AboutPreviewDemo");
  const { preview } = useDemoSamples();
  const samples = useMemo(() => previewSamples(preview), [preview]);
  const [index, setIndex] = useState(0);
  const [opened, setOpened] = useState(false);
  const sample = samples[index];
  function move(direction: number) { setIndex(value => (value + direction + samples.length) % samples.length); }
  return <div className="kd-demo kd-preview" data-feature-demo="preview">
    <div className="kd-preview-stage">
      {opened ? sample.item.type === "note" ? <div className="kd-preview-note"><NoteContent content={sample.item.content} format="markdown" allowLocalImages={false} /></div>
        : sample.item.type === "link" ? <div className="kd-preview-link"><PreviewImage sample={sample} /><div><h4>{sample.item.title}</h4><p>{sample.item.previewDescription}</p><a href={sample.item.url} target="_blank" rel="noreferrer">{t("visitWebsite")}<ExternalLinkIcon /></a></div></div>
          : <div className="kd-preview-open-image"><PreviewImage sample={sample} /></div>
        : <SampleCard sample={sample} onOpen={() => setOpened(true)} />}
    </div>
    <div className="kd-preview-controls">
      {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button */}
      <button type="button" className="ui-control kd-button" aria-label={t("previous")} onClick={() => move(-1)}><ArrowLeftIcon /></button>
      {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button */}
      {opened ? <button type="button" className="ui-control kd-button" onClick={() => setOpened(false)}>{t("backToCard")}</button> : <span className="kd-caption" aria-hidden="true">{t("position", { type: sample.item.type, index: index + 1, total: samples.length })}</span>}
      <span className="kd-live" role="status">{t("status", { index: index + 1, total: samples.length, name: (sample.item.type === "image" ? sample.item.sourceFileName : undefined) ?? sample.item.title })}</span>
      {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button */}
      <button type="button" className="ui-control kd-button" aria-label={t("next")} onClick={() => move(1)}><ArrowRightIcon /></button>
    </div>
  </div>;
}
