import type { Metadata } from "next";
import { ScrollArea } from "@/components/ui/scroll-area";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { SAMPLE_HOSTS } from "../sample-hosts";

export function generateMetadata(): Metadata {
  return designMetadata("scroll-area", getTranslations("en", "SiteDesign")("scrollArea.lede"));
}

/** The frame each example scrolls inside; the scroll container itself only fills it. */
const FRAME = "w-full max-w-72 overflow-hidden rounded-panel border border-border-control bg-bg-canvas";

export default function ScrollAreaPage() {
  const t = getTranslations("en", "SiteDesign");
  const section = (id: "orientation" | "native" | "fade" | "fits") =>
    ({ id, title: t(`scrollArea.sections.${id}.title`), description: t(`scrollArea.sections.${id}.description`) });
  const rows = (count: number) => (
    <ul aria-label={t("scrollArea.listLabel")} className="flex flex-col gap-1 p-4 text-sm text-text-primary">
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>{t("scrollArea.row", { number: index + 1, host: SAMPLE_HOSTS[index % SAMPLE_HOSTS.length] })}</li>
      ))}
    </ul>
  );
  const cards = (
    <div className="flex w-max gap-3 p-4">
      {Array.from({ length: 10 }, (_, index) => (
        <div key={index} className="h-24 w-32 shrink-0 rounded-control-sm bg-bg-raised p-2 text-xs text-text-secondary">{t("scrollArea.card", { number: index + 1 })}</div>
      ))}
    </div>
  );

  return (
    <DesignShell slug="scroll-area" title={t("pages.scrollArea")} lede={t("scrollArea.lede")}>
      <DesignSection {...section("orientation")}>
        <ExampleGrid className="lg:grid-cols-3">
          <DesignExample label={t("scrollArea.vertical")}>
            <div className={`${FRAME} h-64`}><ScrollArea className="h-full">{rows(30)}</ScrollArea></div>
          </DesignExample>
          <DesignExample label={t("scrollArea.horizontal")}>
            <div className={`${FRAME} h-36`}><ScrollArea orientation="horizontal" className="h-full">{cards}</ScrollArea></div>
          </DesignExample>
          <DesignExample label={t("scrollArea.both")}>
            <div className={`${FRAME} h-64`}><ScrollArea orientation="both" className="h-full"><div className="w-160">{rows(30)}</div></ScrollArea></div>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("native")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("scrollArea.nativeBox")}>
            {/* The counter-example this section is about: a native overflow box, kept to show the browser's own scrollbar. */}
            <div role="region" aria-label={t("scrollArea.nativeBox")} tabIndex={0} className="ui-scrollbar h-64 w-full max-w-72 overflow-y-auto rounded-panel border border-border-control bg-bg-canvas">{rows(30)}</div>
          </DesignExample>
          <DesignExample label={t("scrollArea.keepallBox")}>
            <div className={`${FRAME} h-64`}><ScrollArea className="h-full">{rows(30)}</ScrollArea></div>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("fade")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("scrollArea.noFade")}>
            <div className={`${FRAME} h-64`}><ScrollArea className="h-full">{rows(30)}</ScrollArea></div>
          </DesignExample>
          <DesignExample label={t("scrollArea.withFade")}>
            <div className={`${FRAME} h-64`}><ScrollArea className="h-full" viewportClassName="scroll-fade">{rows(30)}</ScrollArea></div>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("fits")}>
        <ExampleGrid>
          <DesignExample label={t("scrollArea.fitsCaption")}>
            <div className="w-full max-w-72 overflow-hidden rounded-panel border border-border-control bg-bg-canvas"><ScrollArea>{rows(3)}</ScrollArea></div>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignUsage
        labels={{ title: t("usage.title"), description: t("usage.description"), use: t("usage.use"), instead: t("usage.instead") }}
        use={t("scrollArea.use")}
        instead={t("scrollArea.instead")}
      />
    </DesignShell>
  );
}
