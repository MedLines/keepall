"use client";

import Link from "next/link";
import { ArrowLeftIcon, LinkIcon } from "@/components/ui/primitives/icons";
import { navigateInPlace } from "./item-open-in-place";
import { ThemeControl } from "./theme-control";
import { buttonClassName } from "@/components/ui/primitives/button";
import { useTranslations } from "@/i18n/use-translations";
import { useDocumentTitle } from "./document-title";

type Props = {
  returnHref: string;
  title: string;
  sourceUrl?: string;
  titleAsHeading?: boolean;
  /** The browser tab's name: the header title unless given, and null to leave the tab as it is (while loading). */
  pageTitle?: string | null;
};

const CONTROL = buttonClassName({ size: "lg", className: "shrink-0" });

export function ItemPageHeader({ returnHref, title, sourceUrl, titleAsHeading = false, pageTitle = title }: Props) {
  const t = useTranslations("ItemPageHeader");
  const Title = titleAsHeading ? "h1" : "span";
  useDocumentTitle(pageTitle === null ? null : [pageTitle]);

  return (
    <header className="z-10 shrink-0 border-b border-border-control bg-bg-canvas">
      <div data-toolbar-row className="mx-auto flex min-h-16 w-full max-w-400 items-center gap-3 px-3 sm:px-5">
        <Link className={CONTROL} href={returnHref} aria-label={t("backToLibrary")}
          onNavigate={event => { if (navigateInPlace(returnHref)) event.preventDefault(); }}>
          <ArrowLeftIcon />
          <span className="max-sm:sr-only">{t("library")}</span>
        </Link>
        <Title className="min-w-0 flex-1 truncate text-base font-semibold text-text-primary sm:text-lg" title={title} dir="auto">
          {title}
        </Title>
        <div className="ms-auto flex shrink-0 items-center gap-2">
          {sourceUrl ? (
            <a className={CONTROL} href={sourceUrl} target="_blank" rel="noopener noreferrer" aria-label={t("sourceLink")}>
              <LinkIcon />
              <span className="max-xl:sr-only">{t("sourceLink")}</span>
            </a>
          ) : null}
          <ThemeControl compact />
        </div>
      </div>
    </header>
  );
}
