import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { DialogSpecimen, OverlayStage } from "../overlay-specimens";
import { ConfirmDialogDemo } from "./confirm-dialog-demo";

export function generateMetadata(): Metadata {
  return designMetadata("confirm-dialog", getTranslations("en", "SiteDesign")("confirmDialog.lede"));
}

export default function ConfirmDialogPage() {
  const t = getTranslations("en", "SiteDesign");
  const guide = (key: "tryIt" | "anatomy" | "usage" | "usageDescription" | "useFor" | "useInstead" | "close" | "cancel") => t(`componentGuide.${key}`);
  const deleteSpecimen = { layout: "confirm" as const, title: t("confirmDialog.deleteTitle"), description: t("confirmDialog.deleteDescription"), closeLabel: guide("close"), className: "max-w-112" };

  return (
    <DesignShell slug="confirm-dialog" title={t("pages.confirmDialog")} lede={t("confirmDialog.lede")}>
      <DesignSection id="try-it" title={guide("tryIt")} description={t("confirmDialog.sections.tryIt")}>
        <ExampleGrid className="sm:grid-cols-3">
          <DesignExample label={t("confirmDialog.examples.default")}><ConfirmDialogDemo kind="delete" /></DesignExample>
          <DesignExample label={t("confirmDialog.examples.details")}><ConfirmDialogDemo kind="trash" /></DesignExample>
          <DesignExample label={t("confirmDialog.examples.fails")}><ConfirmDialogDemo kind="fails" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="anatomy" title={guide("anatomy")} description={t("confirmDialog.sections.anatomy")}>
        <ExampleGrid>
          <DesignExample label={t("confirmDialog.examples.details")}>
            <OverlayStage className="grid place-items-center p-4 sm:p-10">
              <DialogSpecimen layout="confirm" title={t("confirmDialog.trashTitle")} description={t("confirmDialog.trashDescription")} closeLabel={guide("close")} className="max-w-112"
                actions={<><Button tabIndex={-1}>{guide("cancel")}</Button><Button variant="danger" tabIndex={-1}>{t("confirmDialog.trashConfirm")}</Button></>}>
                <p className="text-sm text-text-secondary">{t("confirmDialog.trashDetails")}</p>
              </DialogSpecimen>
            </OverlayStage>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="states" title={t("confirmDialog.sections.states.title")} description={t("confirmDialog.sections.states.description")}>
        <ExampleGrid className="lg:grid-cols-2">
          <DesignExample label={t("confirmDialog.examples.default")}>
            <DialogSpecimen {...deleteSpecimen}
              actions={<><Button tabIndex={-1}>{guide("cancel")}</Button><Button variant="danger" tabIndex={-1}>{t("confirmDialog.deleteConfirm")}</Button></>} />
          </DesignExample>
          <DesignExample label={t("confirmDialog.examples.busy")}>
            <DialogSpecimen {...deleteSpecimen} closeDisabled
              actions={<><Button disabled tabIndex={-1}>{guide("cancel")}</Button><Button variant="danger" disabled aria-busy="true" tabIndex={-1}>{t("confirmDialog.deleting")}</Button></>} />
          </DesignExample>
          <DesignExample label={t("confirmDialog.examples.busyCancel")}>
            <DialogSpecimen {...deleteSpecimen} closeDisabled
              actions={<><Button tabIndex={-1}>{guide("cancel")}</Button><Button variant="danger" disabled aria-busy="true" tabIndex={-1}>{t("confirmDialog.deleting")}</Button></>} />
          </DesignExample>
          <DesignExample label={t("confirmDialog.examples.error")}>
            <DialogSpecimen layout="confirm" title={t("confirmDialog.collectionTitle")} description={t("confirmDialog.collectionDescription")} closeLabel={guide("close")} className="max-w-112"
              error={t("confirmDialog.error")}
              actions={<><Button tabIndex={-1}>{guide("cancel")}</Button><Button variant="danger" tabIndex={-1}>{t("confirmDialog.collectionConfirm")}</Button></>} />
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={guide("usage")} description={guide("usageDescription")}>
        <DesignUsage useLabel={guide("useFor")} use={t("confirmDialog.use")} insteadLabel={guide("useInstead")} instead={t("confirmDialog.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
