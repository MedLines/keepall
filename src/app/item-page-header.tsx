"use client";

import Link from "next/link";
import { ArrowLeftIcon, LinkIcon } from "@/components/ui/icons";
import { ThemeControl } from "./theme-control";
import { buttonClassName } from "@/components/ui/button";
import { useTranslations } from "@/i18n/use-translations";

type Props = {
  returnHref: string;
  title: string;
  sourceUrl?: string;
  titleAsHeading?: boolean;
};

const CONTROL = buttonClassName({ size: "lg", className: "shrink-0" });

export function ItemPageHeader({ returnHref, title, sourceUrl, titleAsHeading = false }: Props) {
  const t = useTranslations("ItemPageHeader");
  const Title = titleAsHeading ? "h1" : "span";

  return (
    <header className="z-10 shrink-0 border-b border-border-control bg-bg-canvas">
      <div data-toolbar-row className="mx-auto flex min-h-16 w-full max-w-[100rem] items-center gap-3 px-3 sm:px-5">
        <Link className={CONTROL} href={returnHref} aria-label={t("backToLibrary")}>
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
