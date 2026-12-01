import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignSection } from "../design-section";
import { TokenCard, TokenGrid } from "../foundation-parts";
import { FONT_FAMILIES, FONT_WEIGHTS, TRACKING_TOKENS, TYPE_CLASS, TYPE_SCALE, WEIGHT_CLASS, readTokenSources, remToPx, tokenValue } from "../foundation-tokens";

export function generateMetadata(): Metadata {
  return designMetadata("type", getTranslations("en", "SiteDesign")("type.lede"));
}

/** Written out whole so Tailwind generates each class. */
const FAMILY_CLASS = { sans: "font-sans", mono: "font-mono" } as const;
const TRACKING_CLASS = { heading: "tracking-heading font-semibold text-heading", eyebrow: "tracking-eyebrow font-semibold text-2xs uppercase" } as const;

export default function TypePage() {
  const t = getTranslations("en", "SiteDesign");
  const sources = readTokenSources();
  const section = (id: "families" | "scale" | "weights" | "tracking") => ({ id, title: t(`type.sections.${id}.title`), description: t(`type.sections.${id}.description`) });

  return (
    <DesignShell slug="type" title={t("pages.type")} lede={t("type.lede")}>
      <DesignSection {...section("families")}>
        <TokenGrid className="md:grid-cols-2">
          {FONT_FAMILIES.map((family) => (
            <TokenCard key={family} name={t(`type.families.${family}`)} token={FAMILY_CLASS[family]} values={[{ value: tokenValue(sources, "font", family).replace(/'/g, "\""), wrap: true }]}>
              <div className={`flex h-48 flex-col justify-start gap-4 bg-bg-canvas p-5 ${FAMILY_CLASS[family]}`}>
                <span className="text-6xl font-medium leading-none tracking-heading">{t("type.specimen")}</span>
                <span className="text-sm leading-relaxed text-text-secondary wrap-anywhere">{t("type.alphabet")}</span>
                {family === "sans" ? <span lang="ar" dir="rtl" className="text-md">{t("type.arabicSample")}</span> : null}
              </div>
            </TokenCard>
          ))}
        </TokenGrid>
      </DesignSection>

      <DesignSection {...section("scale")}>
        <ol className="flex flex-col overflow-hidden rounded-panel border border-border-control bg-bg-surface">
          {TYPE_SCALE.map((step) => {
            const value = tokenValue(sources, "text", step);
            return (
              <li key={step} className="grid gap-x-6 gap-y-2 border-t border-border-control px-4 py-4 first:border-t-0 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] sm:px-5">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{t(`type.steps.${step}`)}</p>
                  <p className="mt-0.5 font-mono text-xs text-text-secondary">{`${TYPE_CLASS[step]} · ${remToPx(value)}px`}</p>
                </div>
                <p aria-hidden="true" className={`min-w-0 self-center leading-snug text-pretty ${TYPE_CLASS[step]}`}>{t("type.sample")}</p>
              </li>
            );
          })}
        </ol>
      </DesignSection>

      <DesignSection {...section("weights")}>
        <TokenGrid className="grid-cols-1 sm:grid-cols-3">
          {FONT_WEIGHTS.map((weight) => (
            <TokenCard key={weight} name={t(`type.weights.${weight}`)} token={WEIGHT_CLASS[weight]} values={[{ value: tokenValue(sources, "font-weight", weight) }]}>
              <div className={`grid h-32 place-items-center bg-bg-canvas text-5xl ${WEIGHT_CLASS[weight]}`}>{t("type.specimen")}</div>
            </TokenCard>
          ))}
        </TokenGrid>
      </DesignSection>

      <DesignSection {...section("tracking")}>
        <TokenGrid className="sm:grid-cols-2">
          {TRACKING_TOKENS.map((name) => (
            <TokenCard key={name} name={t(`type.tracking.${name}`)} token={`tracking-${name}`} values={[{ value: tokenValue(sources, "tracking", name) }]}>
              <div className={`grid h-32 place-items-center bg-bg-canvas ${TRACKING_CLASS[name]}`}>{t("type.trackingSample")}</div>
            </TokenCard>
          ))}
        </TokenGrid>
      </DesignSection>
    </DesignShell>
  );
}
