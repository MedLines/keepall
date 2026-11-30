import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { SearchIcon } from "@/components/ui/icons";
import { fieldClassName, TextField } from "@/components/ui/text-field";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";

export function generateMetadata(): Metadata {
  return designMetadata("text-field", getTranslations("en", "SiteDesign")("textField.lede"));
}

export default function TextFieldPage() {
  const t = getTranslations("en", "SiteDesign");
  const section = (id: "sizes" | "states" | "bare") =>
    ({ id, title: t(`textField.sections.${id}.title`), description: t(`textField.sections.${id}.description`) });

  return (
    <DesignShell slug="text-field" title={t("pages.textField")} lede={t("textField.lede")}>
      <DesignSection {...section("sizes")}>
        <ExampleGrid className="lg:grid-cols-3">
          {(["sm", "md", "lg"] as const).map((size) => (
            <DesignExample key={size} label={t(`textField.${size}`)}>
              <div className="flex w-full max-w-sm items-end gap-2">
                <TextField size={size} label={t("textField.nameLabel")} placeholder={t("textField.placeholder")} className="min-w-0 flex-1" />
                <Button size={size} variant="primary">{t("textField.add")}</Button>
              </div>
            </DesignExample>
          ))}
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("states")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("textField.empty")}>
            <TextField label={t("textField.nameLabel")} placeholder={t("textField.placeholder")} className="w-full max-w-xs" />
          </DesignExample>
          <DesignExample label={t("textField.filled")}>
            <TextField label={t("textField.nameLabel")} defaultValue={t("textField.value")} className="w-full max-w-xs" />
          </DesignExample>
          <DesignExample label={t("textField.withHint")}>
            <TextField label={t("textField.nameLabel")} defaultValue={t("textField.value")} hint={t("textField.hint")} className="w-full max-w-xs" />
          </DesignExample>
          <DesignExample label={t("textField.disabled")}>
            <TextField label={t("textField.nameLabel")} defaultValue={t("textField.value")} disabled className="w-full max-w-xs" />
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("bare")}>
        <ExampleGrid>
          <DesignExample label={t("textField.bareCaption")}>
            <label className="relative w-full max-w-xs">
              <span className="sr-only">{t("textField.searchLabel")}</span>
              <span className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-text-secondary"><SearchIcon className="size-4" /></span>
              <input type="search" placeholder={t("textField.searchPlaceholder")} className={fieldClassName({ size: "lg", className: "w-full ps-10" })} />
            </label>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignUsage
        labels={{ title: t("usage.title"), description: t("usage.description"), use: t("usage.use"), instead: t("usage.instead") }}
        use={t("textField.use")}
        instead={t("textField.instead")}
      />
    </DesignShell>
  );
}
