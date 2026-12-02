import type { Metadata } from "next";
import type { ReactNode } from "react";
import { uiMotion } from "@/components/ui/primitives/motion-tokens";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { MOTION_DELAYS, MOTION_DURATIONS, MOTION_EASINGS, bezierPoints, readTokenSources, readTokens } from "../foundation-tokens";
import {
  DialogDrawerExample, EasingExample, type EasingDemo, LogoExample, MenuExample, NoticeExample, PlaceholderDelayExample, PressExample, Ruler,
  SegmentedExample, type MotionExampleText,
} from "./motion-examples";
import { getDesignTranslations } from "@/i18n/design";

export function generateMetadata(): Metadata {
  return designMetadata("motion", getDesignTranslations()("motion.lede"));
}

type Tier = keyof typeof uiMotion;
const TIERS = Object.keys(uiMotion) as Tier[];

/** Each easing on the real part that uses it, and the timing it runs over there. */
const EASING_DEMO: Record<(typeof MOTION_EASINGS)[number], { demo: EasingDemo; ms: (durations: Map<string, string>) => string | undefined }> = {
  standard: { demo: "segmented", ms: (durations) => durations.get("glide") },
  drawer: { demo: "drawer", ms: () => `${uiMotion.slow.duration * 1000}ms` },
  logo: { demo: "logo", ms: (durations) => durations.get("flourish") },
};

const EXAMPLE_KEYS = [
  "showNotice", "noticeMessage", "undoLabel",
  "openDialog", "dialogTitle", "dialogDescription", "nameLabel", "nameValue", "cancel", "save",
  "openDrawer", "drawerTitle", "drawerDescription", "drawerBody", "press", "layout", "grid", "list", "logoHint",
] as const;

/**
 * A live example with its token underneath: the token on one mono line, its value for people in the page's sans.
 * It fills its cell and the example takes the spare height, so tokens line up across a row.
 */
function Example({ children, token, value, ruler }: { children: ReactNode; token: string; value: ReactNode; ruler?: number }) {
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="flex min-h-20 w-full flex-1 items-start justify-center">{children}</div>
      {ruler === undefined ? null : <Ruler ms={ruler} />}
      <div className="text-center">
        <p className="font-mono text-xs whitespace-nowrap text-text-secondary">{token}</p>
        <div className="mt-0.5 text-sm tabular-nums text-pretty">{value}</div>
      </div>
    </div>
  );
}

export default function MotionPage() {
  const t = getDesignTranslations();
  const { tokens } = readTokenSources();
  const durations = new Map(readTokens(tokens, "motion").map((token) => [token.name, token.value]));
  const delays = new Map(readTokens(tokens, "delay").map((token) => [token.name, token.value]));
  const easings = new Map(readTokens(tokens, "ease").map((token) => [token.name, token.value]));
  const ms = (value: string | undefined) => Number(/^(\d+)ms$/.exec(value ?? "")?.[1] ?? 0);
  const text = Object.fromEntries(EXAMPLE_KEYS.map((key) => [key, t(`motion.examples.${key}`)])) as MotionExampleText;
  const section = (id: "tiers" | "timings" | "easing") => ({ id, title: t(`motion.sections.${id}.title`), description: t(`motion.sections.${id}.description`) });
  const tierExample: Record<Tier, ReactNode> = {
    fast: <MenuExample />,
    moderate: <NoticeExample text={text} />,
    slow: <DialogDrawerExample text={text} />,
  };
  const timingExample: Record<(typeof MOTION_DURATIONS)[number], ReactNode> = {
    quick: <PressExample text={text} />,
    glide: <SegmentedExample text={text} />,
    flourish: <LogoExample text={text} homeLabel={t("homeLabel")} />,
  };

  return (
    <DesignShell slug="motion" title={t("pages.motion")} lede={t("motion.lede")}>
      <DesignSection {...section("tiers")}>
        <ExampleGrid className="md:grid-cols-3">
          {TIERS.map((tier) => {
            const { duration, bounce, exit } = uiMotion[tier];
            const detail = t("motion.tierDetail", { enter: String(Math.round(duration * 1000)), exit: String(Math.round(exit.duration * 1000)), bounce: String(bounce) });
            return (
              <DesignExample fill key={tier} label={`${t(`motion.tiers.${tier}.name`)} · ${t(`motion.tiers.${tier}.use`)}`}>
                <Example token={`uiMotion.${tier}`} value={detail}>{tierExample[tier]}</Example>
              </DesignExample>
            );
          })}
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("timings")}>
        <ExampleGrid className="md:grid-cols-2">
          {MOTION_DURATIONS.map((name) => (
            <DesignExample fill key={name} label={t(`motion.durations.${name}`)}>
              <Example token={`--motion-${name}`} value={t("motion.milliseconds", { value: String(ms(durations.get(name))) })} ruler={ms(durations.get(name))}>{timingExample[name]}</Example>
            </DesignExample>
          ))}
          {MOTION_DELAYS.map((name) => (
            <DesignExample fill key={name} label={t(`motion.delays.${name}`)}>
              <Example token={`--delay-${name}`} value={t("motion.milliseconds", { value: String(ms(delays.get(name))) })} ruler={ms(delays.get(name))}>
                <PlaceholderDelayExample playLabel={t(`motion.play.${name}`)} />
              </Example>
            </DesignExample>
          ))}
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("easing")}>
        <ExampleGrid className="md:grid-cols-3">
          {MOTION_EASINGS.map((name) => {
            const value = easings.get(name) ?? "";
            const points = bezierPoints(value);
            const { demo, ms: timing } = EASING_DEMO[name];
            return (
              <DesignExample fill key={name} label={t(`motion.easings.${name}`)}>
                <Example token={`ease-${name}`} value={(
                  <dl className="mt-1 grid grid-cols-[auto_auto] justify-center gap-x-3 gap-y-0.5">
                    <dt className="text-text-secondary">{t("motion.curve")}</dt><dd className="text-start">{points ? points.join(", ") : value}</dd>
                    <dt className="text-text-secondary">{t("motion.duration")}</dt><dd className="text-start">{t("motion.milliseconds", { value: String(ms(timing(durations))) })}</dd>
                  </dl>
                )}>
                  {points ? <EasingExample points={points} demo={demo} text={text} labels={{ play: t("motion.play.easing"), home: t("homeLabel"), replay: t("motion.replay"), time: t("motion.axisTime"), progress: t("motion.axisProgress") }} /> : null}
                </Example>
              </DesignExample>
            );
          })}
        </ExampleGrid>
      </DesignSection>
    </DesignShell>
  );
}
