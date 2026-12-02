import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Button, IconButton, type ButtonSize, type ButtonVariant } from "@/components/ui/primitives/button";
import { ArrowRightIcon, CloseIcon, DeleteIcon, MoreIcon, PlusIcon } from "@/components/ui/primitives/icons";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { getDesignTranslations } from "@/i18n/design";

export function generateMetadata(): Metadata {
  return designMetadata("button", getDesignTranslations()("button.lede"));
}

const SIZES: readonly ButtonSize[] = ["xs", "sm", "md", "lg"];
const ICON_SIZES = ["sm", "md", "lg"] as const;

/** A stand-in picture from the item colour roles, so the overlay's blur and contrast read (as in button.stories.tsx). */
function OverPicture({ children }: { children: ReactNode }) {
  return (
    <div className="relative grid overflow-hidden rounded-control-xl">
      <div aria-hidden="true" className="absolute inset-0 grid grid-cols-6">
        <span className="bg-item-note" /><span className="bg-item-link" /><span className="bg-item-image" />
        <span className="bg-item-pdf" /><span className="bg-item-markdown" /><span className="bg-item-video" />
      </div>
      <div className="relative flex flex-wrap items-center justify-center gap-2 px-8 py-6">{children}</div>
    </div>
  );
}

export default function ButtonPage() {
  const t = getDesignTranslations();
  const variantLabel: Record<ButtonVariant, string> = {
    secondary: t("button.saveChanges"),
    primary: t("button.saveChanges"),
    danger: t("button.deleteForever"),
    "danger-ghost": t("button.emptyTrash"),
    ghost: t("button.browseAll"),
    overlay: t("button.zoomOut"),
  };
  const section = (id: "variants" | "sizes" | "withIcon" | "iconOnly" | "states") =>
    ({ id, title: t(`button.sections.${id}.title`), description: t(`button.sections.${id}.description`) });

  return (
    <DesignShell slug="button" title={t("pages.button")} lede={t("button.lede")}>
      <DesignSection {...section("variants")}>
        <ExampleGrid className="grid-cols-2 lg:grid-cols-3">
          {(["secondary", "primary", "danger", "danger-ghost", "ghost"] as const).map((variant) => (
            <DesignExample key={variant} label={t(`button.variantNames.${variant}`)}>
              <Button variant={variant}>{variantLabel[variant]}</Button>
            </DesignExample>
          ))}
          <DesignExample label={t("button.variantNames.overlay")}>
            <OverPicture><Button variant="overlay">{variantLabel.overlay}</Button></OverPicture>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("sizes")}>
        <ExampleGrid className="sm:grid-cols-2">
          {SIZES.map((size) => (
            <DesignExample key={size} label={t(`button.sizeNames.${size}`)}>
              <Button size={size}>{t("button.saveChanges")}</Button>
              <Button size={size} variant="primary">{t("button.saveChanges")}</Button>
            </DesignExample>
          ))}
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("withIcon")}>
        <ExampleGrid className="sm:grid-cols-2">
          {SIZES.map((size) => (
            <DesignExample key={size} label={t(`button.sizeNames.${size}`)}>
              <Button size={size}><PlusIcon /><span>{t("button.newNote")}</span></Button>
              <Button size={size} variant="primary"><span>{t("button.openGuide")}</span><ArrowRightIcon /></Button>
            </DesignExample>
          ))}
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("iconOnly")}>
        <ExampleGrid className="grid-cols-2 lg:grid-cols-3">
          {ICON_SIZES.map((size) => (
            <DesignExample key={size} label={t(`button.sizeNames.${size}`)}>
              <IconButton size={size} aria-label={t("button.moreActions")}><MoreIcon /></IconButton>
              <IconButton size={size} variant="primary" aria-label={t("button.newNote")}><PlusIcon /></IconButton>
              <IconButton size={size} variant="ghost" aria-label={t("button.close")}><CloseIcon /></IconButton>
              <IconButton size={size} variant="danger-ghost" aria-label={t("button.delete")}><DeleteIcon /></IconButton>
            </DesignExample>
          ))}
          <DesignExample label={t("button.variantNames.overlay")} className="col-span-2 lg:col-span-3">
            <OverPicture>
              {ICON_SIZES.map((size) => <IconButton key={size} size={size} variant="overlay" aria-label={t("button.moreActions")}><MoreIcon /></IconButton>)}
              <Button size="lg" variant="overlay"><span>{t("button.next")}</span><ArrowRightIcon /></Button>
            </OverPicture>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("states")}>
        <ExampleGrid className="sm:grid-cols-3">
          <DesignExample label={t("button.stateDefault")}>
            <Button>{t("button.saveChanges")}</Button>
            <Button variant="primary">{t("button.saveChanges")}</Button>
          </DesignExample>
          <DesignExample label={t("button.stateDisabled")}>
            <Button disabled>{t("button.saveChanges")}</Button>
            <Button variant="primary" disabled>{t("button.saveChanges")}</Button>
          </DesignExample>
          <DesignExample label={t("button.statePending")}>
            <Button disabled aria-busy="true">{t("button.saving")}</Button>
            <Button variant="primary" disabled aria-busy="true">{t("button.saving")}</Button>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>
    </DesignShell>
  );
}
