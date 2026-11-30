import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { DialogSpecimen } from "../overlay-specimens";
import { EDITOR_PARAGRAPHS } from "./editor-paragraphs";
import { ModalDialogDemo } from "./modal-dialog-demo";

export function generateMetadata(): Metadata {
  return designMetadata("modal-dialog", getTranslations("en", "SiteDesign")("modalDialog.lede"));
}

export default function ModalDialogPage() {
  const t = getTranslations("en", "SiteDesign");
  const close = t("componentGuide.close");
  const rename = { layout: "modal" as const, title: t("modalDialog.renameTitle"), description: t("modalDialog.renameDescription"), closeLabel: close, className: "max-w-120" };
  // The drawn fields sit in an inert box, out of the focus order (the specimen itself is aria-hidden).
  const nameField = (disabled: boolean) => <div inert><TextField label={t("modalDialog.nameLabel")} defaultValue={t("modalDialog.nameValue")} disabled={disabled} size="lg" /></div>;
  const footer = (busy: boolean) => <>
    <Button size="lg" disabled={busy} tabIndex={-1}>{t("componentGuide.cancel")}</Button>
    <Button variant="primary" size="lg" disabled={busy} aria-busy={busy || undefined} tabIndex={-1}>{busy ? t("modalDialog.saving") : t("modalDialog.save")}</Button>
  </>;

  return (
    <DesignShell slug="modal-dialog" title={t("pages.modalDialog")} lede={t("modalDialog.lede")}>
      <DesignSection id="try-it" title={t("componentGuide.tryIt")} description={t("modalDialog.sections.tryIt")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("modalDialog.examples.compact")}><ModalDialogDemo size="compact" /></DesignExample>
          <DesignExample label={t("modalDialog.examples.editor")}><ModalDialogDemo size="editor" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="sizes" title={t("modalDialog.sections.sizes.title")} description={t("modalDialog.sections.sizes.description")}>
        <ExampleGrid>
          <DesignExample label={t("modalDialog.examples.compact")}>
            <DialogSpecimen {...rename} actions={footer(false)}>{nameField(false)}</DialogSpecimen>
          </DesignExample>
          <DesignExample label={t("modalDialog.examples.editor")}>
            <DialogSpecimen layout="modal" title={t("modalDialog.editTitle")} description={t("modalDialog.editDescription")} closeLabel={close} className="h-128 max-w-168" actions={footer(false)}>
              <div inert><TextField label={t("modalDialog.titleLabel")} defaultValue={t("modalDialog.titleValue")} size="lg" /></div>
              {EDITOR_PARAGRAPHS.map((key) => <p key={key} className="text-sm leading-relaxed text-text-primary">{t(`modalDialog.${key}`)}</p>)}
            </DialogSpecimen>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="states" title={t("modalDialog.sections.states.title")} description={t("modalDialog.sections.states.description")}>
        <ExampleGrid className="lg:grid-cols-2">
          <DesignExample label={t("modalDialog.examples.saving")}>
            <DialogSpecimen {...rename} closeDisabled actions={footer(true)}>{nameField(true)}</DialogSpecimen>
          </DesignExample>
          <DesignExample label={t("modalDialog.examples.footerOnly")}>
            <DialogSpecimen layout="modal" title={t("modalDialog.exportTitle")} description={t("modalDialog.exportDescription")} closeLabel={close} className="max-w-120"
              actions={<><Button size="lg" tabIndex={-1}>{t("componentGuide.cancel")}</Button><Button variant="primary" size="lg" tabIndex={-1}>{t("modalDialog.export")}</Button></>} />
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("modalDialog.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("modalDialog.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
