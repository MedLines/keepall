import Link from "next/link";
import { getTranslations } from "@/i18n/server";
import { ArrowRightIcon } from "@/components/ui/primitives/icons";
import { sitePath, type SiteLanguage } from "../../website-routes";
import { ReadingDemo, PdfDemo, NotesDemo, ImageToolsDemo, VideoDemo, PreviewDemo, ImportDemo } from "./feature-demos";

const features = [
  { id: "reading", key: "reading", className: "ka-bento-reading", href: "/help/saved-articles", Demo: ReadingDemo },
  { id: "pdfs", key: "pdfs", className: "ka-bento-pdf", href: "/help/documents", Demo: PdfDemo },
  { id: "image-tools", key: "imageTools", className: "ka-bento-images", href: "/help/images-and-videos#palette", Demo: ImageToolsDemo },
  { id: "notes", key: "notes", className: "ka-bento-notes", href: "/help/notes", Demo: NotesDemo },
  { id: "video", key: "video", className: "ka-bento-video", href: "/help/images-and-videos#videos", Demo: VideoDemo },
  { id: "preview", key: "preview", className: "ka-bento-preview", href: "/help/preview", Demo: PreviewDemo },
  { id: "import", key: "import", className: "ka-bento-import", href: "/help/import", Demo: ImportDemo },
] as const;

export function FeatureBento({ lang }: { lang: SiteLanguage }) {
  const t = getTranslations(lang, "AboutFeatureBento");
  return <section className="ka-bento-section ka-wrap" aria-labelledby="features-title">
    <div className="ka-section-heading"><h2 id="features-title">{t("title")}</h2></div>
    <div className="ka-bento">
      {features.map(({ id, key, className, href, Demo }) =>
        <article key={id} id={id} className={`ka-bento-card ${className}`} aria-labelledby={`${id}-title`}>
          <div className="ka-bento-copy"><h3 id={`${id}-title`}><Link href={sitePath(lang, href)}>{t(`features.${key}.title`)}<ArrowRightIcon /></Link></h3><p>{t(`features.${key}.description`)}</p></div>
          <div className="ka-bento-visual"><Demo /></div>
        </article>
      )}
    </div>
    <p className="ka-bento-footnote">{t.rich("footnote", {
      offline: (chunks) => <Link href={sitePath(lang, "/help/offline")}>{chunks}</Link>,
      privacy: (chunks) => <Link href={sitePath(lang, "/privacy")}>{chunks}</Link>,
    })}</p>
  </section>;
}
