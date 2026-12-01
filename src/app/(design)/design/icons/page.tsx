import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import type { ComponentType } from "react";
import * as shellIcons from "@/components/ui/icons";
import { DESIGN_PAGES } from "@/app/design-site";
import { getTranslations } from "@/i18n/server";
import { DesignLink } from "../design-link";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignSection } from "../design-section";
import { readAppSource } from "../foundation-tokens";
import { readIconCatalogue, readIconMetrics, type IconEntry } from "./icon-catalogue";

export function generateMetadata(): Metadata {
  return designMetadata("icons", getTranslations("en", "SiteDesign")("icons.lede"));
}

// SidebarChevronIcon needs `expanded`; the others ignore it.
const ICONS = shellIcons as unknown as Record<string, ComponentType<{ expanded?: boolean }>>;

/** One icon with its component name, and a note when it mirrors. */
function IconTile({ entry, mirrorsLabel, unusedLabel }: { entry: IconEntry; mirrorsLabel: string; unusedLabel?: string }) {
  const Icon = ICONS[entry.name];
  return (
    <li className="relative flex min-w-0 flex-col items-center gap-3 rounded-control-xl border border-border-control bg-bg-surface px-2 pt-6 pb-3">
      <Icon expanded />
      <span className="max-w-full font-mono text-2xs whitespace-nowrap text-text-secondary text-center">{entry.name}</span>
      {entry.mirrors ? <span className="absolute end-3 top-2 text-2xs text-text-secondary">{mirrorsLabel}</span> : null}
      {unusedLabel ? <span className="text-2xs text-text-secondary">{unusedLabel}</span> : null}
    </li>
  );
}

export default function IconsPage() {
  const t = getTranslations("en", "SiteDesign");
  const source = readFileSync(join(process.cwd(), "src/components/ui/icons.tsx"), "utf8");
  const entries = readIconCatalogue(source);
  const mirrored = entries.filter((entry) => entry.mirrors);
  const metrics = readIconMetrics(source);
  // An icon counts as used when its name appears anywhere in the app outside icons.tsx.
  const appSource = readAppSource(["components/ui/icons.tsx"]);
  const unused = (name: string) => !new RegExp(`\\b${name}\\b`).test(appSource);
  // DocumentIcon's file types live on its own page; link there once that page exists.
  const documentIconBuilt = DESIGN_PAGES.some((page) => page.slug === "document-icon" && page.built);
  const section = (id: "direction" | "files") => ({ id, title: t(`icons.sections.${id}.title`), description: t(`icons.sections.${id}.description`) });
  const setDescription = t("icons.sections.set.description", { size: String(metrics.size), stroke: String(metrics.stroke) });

  return (
    <DesignShell slug="icons" title={t("pages.icons")} lede={t("icons.lede")}>
      <DesignSection id="set" title={t("icons.sections.set.title")} description={setDescription}>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 xl:grid-cols-5">
          {entries.map((entry) => <IconTile key={entry.name} entry={entry} mirrorsLabel={t("icons.mirrors")} unusedLabel={unused(entry.name) ? t("notUsedYet") : undefined} />)}
        </ul>
      </DesignSection>

      <DesignSection {...section("direction")}>
        <div className="grid gap-px overflow-hidden rounded-panel border border-border-control bg-border-control sm:grid-cols-2">
          {(["ltr", "rtl"] as const).map((direction) => (
            <figure key={direction} className="flex flex-col bg-bg-surface">
              <div aria-hidden="true" inert dir={direction} className="flex min-h-28 flex-1 flex-wrap items-center justify-center gap-6 p-6">
                {mirrored.map((entry) => {
                  const Icon = ICONS[entry.name];
                  return <Icon key={entry.name} expanded />;
                })}
              </div>
              <figcaption className="px-4 pb-3 text-center text-xs text-text-secondary">{t(direction === "ltr" ? "icons.leftToRight" : "icons.rightToLeft")}</figcaption>
            </figure>
          ))}
        </div>
      </DesignSection>

      {documentIconBuilt ? (
        <DesignSection {...section("files")}>
          <DesignLink slug="document-icon" className="text-sm font-medium underline decoration-border-edge underline-offset-4 hover:decoration-text-primary">
            {t("icons.documentIconLink")}
          </DesignLink>
        </DesignSection>
      ) : null}
    </DesignShell>
  );
}
