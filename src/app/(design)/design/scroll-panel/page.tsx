import type { Metadata } from "next";
import { ScrollPanel } from "@/components/ui/scroll-panel";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { SAMPLE_HOSTS } from "../sample-hosts";
import { ReadingPanel } from "./reading-panel";

export function generateMetadata(): Metadata {
  return designMetadata("scroll-panel", getTranslations("en", "SiteDesign")("scrollPanel.lede"));
}

/** The frame each example scrolls inside; the panel itself only fills it. */
const FRAME = "w-full max-w-72 overflow-hidden rounded-panel border border-border-control bg-bg-canvas text-sm text-text-primary";

const FLEX_FRAME = "flex h-80 w-full max-w-sm flex-col overflow-hidden rounded-panel border border-border-control bg-bg-canvas text-sm text-text-primary";
const FLEX_HEADER = "shrink-0 border-b border-border-control px-4 py-3 text-sm font-semibold text-text-primary";
const FLEX_FOOTER = "shrink-0 border-t border-border-control px-4 py-3 text-xs text-text-secondary";

export default function ScrollPanelPage() {
  const t = getTranslations("en", "SiteDesign");
  const section = (id: "viewport" | "flex" | "orientation") =>
    ({ id, title: t(`scrollPanel.sections.${id}.title`), description: t(`scrollPanel.sections.${id}.description`) });
  const rows = (count: number) => Array.from({ length: count }, (_, index) => (
    <p key={index}>{t("scrollPanel.row", { number: index + 1, host: SAMPLE_HOSTS[index % SAMPLE_HOSTS.length] })}</p>
  ));
  const ROWS = "flex flex-col gap-1 p-4";

  return (
    <DesignShell slug="scroll-panel" title={t("pages.scrollPanel")} lede={t("scrollPanel.lede")}>
      <DesignSection {...section("viewport")}>
        <ExampleGrid>
          <DesignExample label={t("scrollPanel.readingCaption")}>
            <ReadingPanel />
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("flex")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("scrollPanel.flexCaption")}>
            <div className={FLEX_FRAME}>
              <p className={FLEX_HEADER}>{t("scrollPanel.flexTitle")}</p>
              <ScrollPanel className="flex min-h-0 flex-1 flex-col" viewportClassName="scroll-fade min-h-0 flex-1 overscroll-contain" contentClassName={ROWS}>
                {rows(24)}
              </ScrollPanel>
              <p className={FLEX_FOOTER}>{t("scrollPanel.flexFooter", { count: 24 })}</p>
            </div>
          </DesignExample>
          <DesignExample label={t("scrollPanel.nativeCaption")}>
            <div className={FLEX_FRAME}>
              <p className={FLEX_HEADER}>{t("scrollPanel.flexTitle")}</p>
              {/* The counter-example this section is about: a native overflow box keeps the browser's scrollbar. */}
              <div role="region" aria-label={t("scrollPanel.nativeCaption")} tabIndex={0} className={`ui-scrollbar min-h-0 flex-1 overflow-y-auto ${ROWS}`}>{rows(24)}</div>
              <p className={FLEX_FOOTER}>{t("scrollPanel.flexFooter", { count: 24 })}</p>
            </div>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("orientation")}>
        <ExampleGrid className="lg:grid-cols-3">
          <DesignExample label={t("scrollPanel.vertical")}>
            <div className={`${FRAME} h-64`}><ScrollPanel className="h-full" contentClassName={ROWS}>{rows(30)}</ScrollPanel></div>
          </DesignExample>
          <DesignExample label={t("scrollPanel.horizontal")}>
            <div className={`${FRAME} h-36`}>
              <ScrollPanel orientation="horizontal" className="h-full" contentClassName="flex w-max gap-3 p-4">
                {Array.from({ length: 10 }, (_, index) => (
                  <div key={index} className="h-24 w-32 shrink-0 rounded-control-sm bg-bg-raised p-2 text-xs text-text-secondary">{t("scrollPanel.card", { number: index + 1 })}</div>
                ))}
              </ScrollPanel>
            </div>
          </DesignExample>
          <DesignExample label={t("scrollPanel.both")}>
            <div className={`${FRAME} h-64`}><ScrollPanel orientation="both" className="h-full" contentClassName={`${ROWS} w-160`}>{rows(30)}</ScrollPanel></div>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignUsage
        labels={{ title: t("usage.title"), description: t("usage.description"), use: t("usage.use"), instead: t("usage.instead") }}
        use={t("scrollPanel.use")}
        instead={t("scrollPanel.instead")}
      />
    </DesignShell>
  );
}
