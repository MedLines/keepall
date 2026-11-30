import Image from "next/image";
import { getTranslations } from "@/i18n/server";
import type { SiteLanguage } from "../../website-routes";
import libraryImage from "../../../../public/marketing/app-library.webp";
import collectionImage from "../../../../public/marketing/app-collections-overview.webp";
import searchImage from "../../../../public/marketing/app-search.webp";
import tagsImage from "../../../../public/marketing/app-tags.webp";

const previews = {
  library: libraryImage,
  collection: collectionImage,
  search: searchImage,
  tags: tagsImage,
};

export function LibraryPreview({ lang, view = "library", eager = false }: { lang: SiteLanguage; view?: keyof typeof previews; eager?: boolean }) {
  const t = getTranslations(lang, "AboutLibraryPreview");
  return <div className="ka-app-preview"><Image src={previews[view]} alt={t(view)} width={1440} height={860} sizes="(max-width: 520px) 670px, (max-width: 1100px) 90vw, 1040px" loading={eager ? "eager" : "lazy"} /></div>;
}
