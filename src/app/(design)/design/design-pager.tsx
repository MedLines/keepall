"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "@/components/ui/primitives/icons";
import type { DesignPage } from "@/app/design-site";
import { DesignLink } from "./design-link";
import { useDesignTranslations } from "@/i18n/design";

const CARD = "group flex min-h-24 flex-col justify-center gap-1 rounded-panel border border-border-control bg-bg-surface px-5 py-4 hover:bg-bg-raised";

/** The Previous and Next cards at the foot of a page. */
export function DesignPager({ previous, next }: { previous: DesignPage | null; next: DesignPage | null }) {
  const t = useDesignTranslations();
  return (
    <nav aria-label={t("pagerLabel")} className="mt-20 grid gap-3 border-t border-border-control pt-8 sm:grid-cols-2">
      {previous ? (
        <DesignLink slug={previous.slug} className={CARD}>
          <span className="flex items-center gap-1 text-sm text-text-secondary"><ArrowLeftIcon className="size-4" />{t("previous")}</span>
          <span className="text-lg font-medium">{t(`pages.${previous.name}`)}</span>
        </DesignLink>
      ) : <span aria-hidden="true" className="max-sm:hidden" />}
      {next ? (
        <DesignLink slug={next.slug} className={`${CARD} items-end text-end`}>
          <span className="flex items-center gap-1 text-sm text-text-secondary">{t("next")}<ArrowRightIcon className="size-4" /></span>
          <span className="text-lg font-medium">{t(`pages.${next.name}`)}</span>
        </DesignLink>
      ) : null}
    </nav>
  );
}
