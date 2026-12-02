"use client";

import { articleImages, type SavedArticle } from "@/domain/article";
import type { LinkItem } from "@/domain/link";
import { ArticleContent } from "./article-content";
import { useAssetObjectUrl } from "./use-asset-object-url";
import { useArticleCapture } from "./use-article-capture";
import { Button } from "@/components/ui/primitives/button";
import { useFormatLocale, useTranslations } from "@/i18n/use-translations";

function LocalArticlePreview({ assetId }: { assetId: string }) {
  const url = useAssetObjectUrl(assetId);
  if (!url) return null;
  // eslint-disable-next-line @next/next/no-img-element -- saved IndexedDB Blob; no remote fallback
  return <img src={url} alt="" className="media-outline mt-6 max-h-96 w-full rounded-input object-contain" />;
}

function SavedArticleHeader({ article, previewAssetId }: { article: SavedArticle; previewAssetId: string | null }) {
  const t = useTranslations("ArticleReader");
  const locale = useFormatLocale();
  const sourceName = article.siteName || new URL(article.sourceUrl).hostname.replace(/^www\./, "");
  return <header className="mb-8 mt-6 border-b border-border-control pb-7">
    <p className="text-sm font-medium text-text-secondary">{sourceName}</p>
    <h1 className="mt-3 break-words text-3xl font-semibold leading-tight tracking-tight text-pretty sm:text-4xl" dir="auto">{article.title}</h1>
    {article.author || article.publishedAt ? <p className="mt-4 flex flex-wrap gap-x-2 gap-y-1 text-sm leading-relaxed text-text-secondary">
      {article.author ? <span>{article.author}</span> : null}
      {article.author && article.publishedAt ? <span aria-hidden="true">·</span> : null}
      {article.publishedAt ? <time dateTime={article.publishedAt}>{new Date(article.publishedAt).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}</time> : null}
    </p> : null}
    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-text-secondary">
      <a href={article.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-text-primary">{t("openOriginal")}</a>
      <span>{t.rich("savedOn", { date: new Date(article.capturedAt).toLocaleDateString(locale), time: (chunks) => <time dateTime={new Date(article.capturedAt).toISOString()}>{chunks}</time> })}</span>
    </div>
    {previewAssetId ? <LocalArticlePreview assetId={previewAssetId} /> : null}
  </header>;
}

export function ArticleReader({ link, onSaved, disabled = false }: { link: LinkItem; onSaved: (link: LinkItem) => void; disabled?: boolean }) {
  const t = useTranslations("ArticleReader");
  const { saving, error, saved, capture } = useArticleCapture(link, onSaved, disabled);
  const article = link.article;
  const minutes = article ? Math.max(1, Math.ceil(article.text.trim().split(/\s+/).length / 225)) : 0;
  return <section aria-label={t("savedArticle")} className={article ? "mx-auto max-w-184 px-2 pb-3 pt-7 sm:px-7 sm:pt-10" : "mt-10 border-t border-border-control pt-7"}>
    <div className="flex flex-wrap items-start justify-between gap-4">
      {article ? <p className="flex min-h-11 items-center text-sm text-text-secondary">{t("summary", { minutes })}</p> : <div>
        <h2 className="text-xl font-semibold">{t("readOffline")}</h2>
        <p className="mt-2 text-sm leading-relaxed text-text-secondary">{t("readOfflineDescription")}</p>
      </div>}
      <Button size="lg" disabled={disabled || saving} onClick={() => void capture()}>{saving ? t("saving") : error ? t("retry") : article ? t("update") : t("save")}</Button>
    </div>
    {error ? <p role="alert" className="mt-4 text-sm leading-relaxed text-text-danger">{t("failed", { error })}</p> : null}
    {saved ? <p role="status" className="mt-4 text-sm text-text-secondary">{articleImages(article?.content).some(image => !image.assetId) ? t("savedMissingImages") : t("saved")}</p> : null}
    {article ? <>
      <SavedArticleHeader article={article} previewAssetId={link.previewAssetId} />
      <ArticleContent article={article} />
    </> : null}
  </section>;
}
