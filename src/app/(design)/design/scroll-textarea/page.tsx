import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { ScrollTextarea } from "@/components/ui/scroll-textarea";
import { TextField } from "@/components/ui/text-field";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";

export function generateMetadata(): Metadata {
  return designMetadata("scroll-textarea", getTranslations("en", "SiteDesign")("scrollTextarea.lede"));
}

/** The field surface and padding TextField uses, on the textarea's scroll root; the text size comes from the label. */
const FIELD = "ui-field h-40 px-3 py-3";
const LABEL = "grid w-full max-w-sm gap-2 text-sm text-text-primary";

export default function ScrollTextareaPage() {
  const t = getTranslations("en", "SiteDesign");
  const section = (id: "states" | "form") =>
    ({ id, title: t(`scrollTextarea.sections.${id}.title`), description: t(`scrollTextarea.sections.${id}.description`) });

  return (
    <DesignShell slug="scroll-textarea" title={t("pages.scrollTextarea")} lede={t("scrollTextarea.lede")}>
      <DesignSection {...section("states")}>
        <ExampleGrid className="lg:grid-cols-3">
          <DesignExample label={t("scrollTextarea.empty")}>
            <label className={LABEL}>
              <span className="font-medium">{t("scrollTextarea.noteLabel")}</span>
              <ScrollTextarea className={FIELD} placeholder={t("scrollTextarea.placeholder")} />
            </label>
          </DesignExample>
          <DesignExample label={t("scrollTextarea.filled")}>
            <label className={LABEL}>
              <span className="font-medium">{t("scrollTextarea.noteLabel")}</span>
              <ScrollTextarea className={FIELD} defaultValue={t("scrollTextarea.noteValue")} />
            </label>
          </DesignExample>
          <DesignExample label={t("scrollTextarea.disabled")}>
            <label className={LABEL}>
              <span className="font-medium">{t("scrollTextarea.noteLabel")}</span>
              <ScrollTextarea className={FIELD} defaultValue={t("scrollTextarea.noteValue")} disabled />
            </label>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("form")}>
        <ExampleGrid>
          <DesignExample label={t("scrollTextarea.formCaption")}>
            <div className="flex w-full max-w-md flex-col gap-4">
              <TextField label={t("scrollTextarea.titleLabel")} defaultValue={t("scrollTextarea.titleValue")} />
              <label className="grid gap-2 text-sm text-text-primary">
                <span className="font-medium">{t("scrollTextarea.noteLabel")}</span>
                <ScrollTextarea className={FIELD} defaultValue={t("scrollTextarea.noteValue")} />
              </label>
              <div className="flex justify-end gap-2">
                <Button size="lg">{t("scrollTextarea.cancel")}</Button>
                <Button size="lg" variant="primary">{t("scrollTextarea.save")}</Button>
              </div>
            </div>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignUsage
        labels={{ title: t("usage.title"), description: t("usage.description"), use: t("usage.use"), instead: t("usage.instead") }}
        use={t("scrollTextarea.use")}
        instead={t("scrollTextarea.instead")}
      />
    </DesignShell>
  );
}
