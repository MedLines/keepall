import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignSection } from "../design-section";
import { COLOR_GROUPS, readColorRoles, type ColorGroup } from "./color-roles";
import { ColorSwatch } from "./color-swatch";

export function generateMetadata(): Metadata {
  return designMetadata("colors", getTranslations("en", "SiteDesign")("colors.lede"));
}

export default function ColorsPage() {
  const t = getTranslations("en", "SiteDesign");
  // Read at build time: the page is static, and the values are the ones the app ships.
  const roles = new Map(readColorRoles(readFileSync(join(process.cwd(), "src/app/styles/tokens.css"), "utf8")).map((role) => [role.name, role]));
  const labels = { light: t("colors.light"), dark: t("colors.dark"), sample: t("colors.sample") };
  return (
    <DesignShell slug="colors" title={t("pages.colors")} lede={t("colors.lede")}>
      {(Object.keys(COLOR_GROUPS) as ColorGroup[]).map((group) => (
        <DesignSection key={group} id={group} title={t(`colors.groups.${group}.title`)} description={t(`colors.groups.${group}.description`)}>
          <ul className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-3">
            {COLOR_GROUPS[group].map((name) => {
              const role = roles.get(name);
              return role ? <ColorSwatch key={name} role={role} name={t(`colors.roles.${name}`)} palette={roles} labels={labels} /> : null;
            })}
          </ul>
        </DesignSection>
      ))}
    </DesignShell>
  );
}
