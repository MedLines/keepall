"use client";

import { createElement, useMemo, type ReactNode } from "react";
import { parseArticleContent, type ArticleElement, type ArticleNode, type SavedArticle } from "@/domain/article";
import { LocalAssetImage } from "./local-asset-image";
import { useTranslations } from "@/i18n/use-translations";
import { ScrollArea } from "@/components/ui/primitives/scroll-area";
import "./article-content.css";

function ArticleImage({ image }: { image: ArticleElement }) {
  const t = useTranslations("ArticleContent");
  return image.assetId
    ? <LocalAssetImage assetId={image.assetId} alt={image.alt ?? ""} />
    : <span role="img" aria-label={image.alt || t("unavailableImage")} className="my-5 block rounded-input border border-border-control bg-bg-control p-4 text-sm text-text-secondary">{image.alt ? t("imageNotSavedDescribed", { alt: image.alt }) : t("imageNotSaved")}</span>;
}

function renderNode(node: ArticleNode, key: number): ReactNode {
  if ("text" in node) return node.text;
  if (node.tag === "img") return <ArticleImage key={key} image={node} />;
  const tag = node.tag === "h1" ? "h2" : node.tag === "section" ? "div" : node.tag;
  const props = node.tag === "a" && node.href
    ? { key, href: node.href, target: "_blank", rel: "noopener noreferrer" }
    : node.tag === "ol" && node.start !== undefined ? { key, start: node.start } : { key };
  const element = createElement(tag, props, ...(node.tag === "br" || node.tag === "hr" ? [] : node.children.map(renderNode)));
  // Wide code and tables scroll sideways on the shared track, not a native scrollbar.
  if (node.tag === "pre" || node.tag === "table") return <div key={key} className={node.tag === "pre" ? "article-scroll article-code" : "article-scroll"}><ScrollArea orientation="horizontal">{element}</ScrollArea></div>;
  return element;
}

export function ArticleContent({ article }: { article: SavedArticle }) {
  const t = useTranslations("ArticleContent");
  const content = useMemo(() => {
    if (!article.content) return;
    try { return parseArticleContent(article.content); } catch { return; }
  }, [article.content]);
  return <article aria-label={t("articleText")} className="article-content" dir="auto">
    {content ? content.map(renderNode) : article.text.split(/\n\s*\n/).filter(part => part.trim()).map((part, index) => <p key={index} className="whitespace-pre-wrap">{part}</p>)}
  </article>;
}
