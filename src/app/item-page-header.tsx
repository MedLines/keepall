"use client";

import Link from "next/link";
import { ArrowLeftIcon, LinkIcon } from "./shell-icons";
import { ThemeControl } from "./theme-control";
import { buttonClassName } from "@/components/ui/button";
import { useTranslations } from "@/i18n/use-translations";

type Props = {
  returnHref: string;
  title: string;
  sourceUrl?: string;
  titleAsHeading?: boolean;
};

const CONTROL = buttonClassName({ size: "none", className: "min-h-11 shrink-0 px-3 text-sm font-medium" });

export function ItemPageHeader({ returnHref, title, sourceUrl, titleAsHeading = false }: Props) {
  const t = useTranslations("ItemPageHeader");
  const Title = titleAsHeading ? "h1" : "span";

  return (
    <header className="z-10 shrink-0 border-b border-border-control bg-bg-canvas">
      <div className="mx-auto flex min-h-16 w-full max-w-[100rem] items-center gap-3 px-3 sm:px-5">
        <Link className={`${CONTROL} gap-1.5 sm:ps-2`} href={returnHref} aria-label={t("backToLibrary")}>
          {/* The chevron's ink fills ~4.5px of its 18px box; trim the dead space so the icon side reads slightly tighter than the label side. */}
          <ArrowLeftIcon className="-mx-1" />
          <span className="hidden sm:inline">{t("library")}</span>
        </Link>
        <Title className="min-w-0 flex-1 truncate text-base font-semibold text-text-primary sm:text-lg" title={title} dir="auto">
          {title}
        </Title>
        <div className="ms-auto flex shrink-0 items-center gap-2">
          {sourceUrl ? (
            <a className={`${CONTROL} gap-1.5 xl:ps-2`} href={sourceUrl} target="_blank" rel="noopener noreferrer" aria-label={t("sourceLink")}>
              <LinkIcon />
              <span className="hidden xl:inline">{t("sourceLink")}</span>
            </a>
          ) : null}
          <ThemeControl compact />
        </div>
      </div>
    </header>
  );
}
