import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { uiMotion } from "@/components/ui/motion-tokens";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { TokenCard, TokenGrid } from "../foundation-parts";
import { MOTION_DELAYS, MOTION_DURATIONS, MOTION_EASINGS, bezierPoints, readTokenSources, readTokens } from "../foundation-tokens";
import { MotionDemo, type MotionTier } from "./motion-demo";

export function generateMetadata(): Metadata {
  return designMetadata("motion", getTranslations("en", "SiteDesign")("motion.lede"));
}

const TIERS = Object.keys(uiMotion) as MotionTier[];

/** A duration as a bar against the longest timing on the page. */
function DurationBar({ ms, longest }: { ms: number; longest: number }) {
  return (
    <div className="flex h-24 items-center bg-bg-canvas px-4">
      {/* Inline style: a runtime value, the bar's share of the longest timing. Custom properties pass shadcn/no-inline-styles outright. */}
      <span className="block h-3 w-(--bar) rounded-control-xs bg-action-primary" style={{ "--bar": `${(ms / longest) * 100}%` } as CSSProperties} />
    </div>
  );
}

/** A cubic-bezier curve on a unit square, x to the right and progress upward. */
function EasingCurve({ points }: { points: [number, number, number, number] }) {
  const [x1, y1, x2, y2] = points;
  const at = (x: number, y: number) => `${x * 100} ${100 - y * 100}`;
  return (
    <div className="grid h-40 place-items-center bg-bg-canvas p-4">
      <svg viewBox="-4 -4 108 108" className="size-32 overflow-visible">
        <path d="M0 100 H100 M0 100 V0" className="fill-none stroke-border-edge" strokeWidth="1" />
        <path d={`M${at(0, 0)} L${at(x1, y1)} M${at(1, 1)} L${at(x2, y2)}`} className="fill-none stroke-text-secondary" strokeWidth="1" strokeDasharray="3 3" />
        <path d={`M${at(0, 0)} C${at(x1, y1)} ${at(x2, y2)} ${at(1, 1)}`} className="fill-none stroke-text-primary" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export default function MotionPage() {
  const t = getTranslations("en", "SiteDesign");
  const { tokens } = readTokenSources();
  const durations = new Map(readTokens(tokens, "motion").map((token) => [token.name, token.value]));
  const delays = new Map(readTokens(tokens, "delay").map((token) => [token.name, token.value]));
  const easings = new Map(readTokens(tokens, "ease").map((token) => [token.name, token.value]));
  const ms = (value: string | undefined) => Number(/^(\d+)ms$/.exec(value ?? "")?.[1] ?? 0);
  const timings = [
    ...MOTION_DURATIONS.map((name) => ({ key: name, name: t(`motion.durations.${name}`), token: `--motion-${name}`, value: durations.get(name) ?? "" })),
    ...MOTION_DELAYS.map((name) => ({ key: name, name: t(`motion.delays.${name}`), token: `--delay-${name}`, value: delays.get(name) ?? "" })),
  ];
  const longest = Math.max(...timings.map((timing) => ms(timing.value)));
  const section = (id: "tiers" | "timings" | "easing") => ({ id, title: t(`motion.sections.${id}.title`), description: t(`motion.sections.${id}.description`) });

  return (
    <DesignShell slug="motion" title={t("pages.motion")} lede={t("motion.lede")}>
      <DesignSection {...section("tiers")}>
        <ExampleGrid className="md:grid-cols-3">
          {TIERS.map((tier) => {
            const { duration, bounce, exit } = uiMotion[tier];
            const detail = t("motion.tierDetail", { enter: String(Math.round(duration * 1000)), exit: String(Math.round(exit.duration * 1000)), bounce: String(bounce) });
            return (
              <DesignExample key={tier} label={`${t(`motion.tiers.${tier}.name`)} · ${t(`motion.tiers.${tier}.use`)}`}>
                <div className="flex w-full flex-col items-center gap-3">
                  <MotionDemo tier={tier} playLabel={t(`motion.tiers.${tier}.play`)} />
                  <p className="font-mono text-2xs text-text-secondary">{detail}</p>
                </div>
              </DesignExample>
            );
          })}
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("timings")}>
        <TokenGrid className="sm:grid-cols-2">
          {timings.map((timing) => (
            <TokenCard key={timing.key} name={timing.name} token={timing.token} values={[{ value: timing.value }]}>
              <DurationBar ms={ms(timing.value)} longest={longest} />
            </TokenCard>
          ))}
        </TokenGrid>
      </DesignSection>

      <DesignSection {...section("easing")}>
        <TokenGrid className="sm:grid-cols-2">
          {MOTION_EASINGS.map((name) => {
            const value = easings.get(name) ?? "";
            const points = bezierPoints(value);
            return (
              <TokenCard key={name} name={t(`motion.easings.${name}`)} token={`ease-${name}`} values={[{ value }]}>
                {points ? <EasingCurve points={points} /> : null}
              </TokenCard>
            );
          })}
        </TokenGrid>
      </DesignSection>
    </DesignShell>
  );
}
