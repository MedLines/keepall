"use client";

import { useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { ArrowLeftIcon, ArrowRightIcon, PlayIcon } from "@/components/ui/icons";
import { RecordedDemo } from "./recorded-demo";
import { HeroFlightLayer, useHeroFlight } from "./hero-flight";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useTranslations } from "@/i18n/use-translations";

const SCENE = { landscapeTravel: 220, stackTop: 108, stackStep: 24, cardBottom: 786 };

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (query.addEventListener) {
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }
  query.addListener(onChange);
  return () => query.removeListener(onChange);
}

function reducedMotionPreference() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function HeroScene({ children, preview }: { children: ReactNode; preview: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = useSyncExternalStore(subscribeReducedMotion, reducedMotionPreference, () => false);
  const { scrollY, scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const landscapeY = useTransform(scrollYProgress, [0, 1], [0, SCENE.landscapeTravel]);
  const { layout, distance, headerFadeOpacity } = useHeroFlight(ref, scrollY, reduceMotion);
  return (
    <>
    {/* eslint-disable-next-line shadcn/no-inline-styles -- Motion value follows scroll. */}
    <motion.div className="ka-header-scroll-fade" aria-hidden="true" style={{ opacity: headerFadeOpacity }} />
    <section ref={ref} className="ka-hero" aria-labelledby="ka-title">
      {/* eslint-disable-next-line shadcn/no-inline-styles -- Motion value follows scroll. */}
      <motion.div className="ka-landscape" aria-hidden="true" style={{ y: reduceMotion ? 0 : landscapeY }} />
      <div className="ka-hero-intro">
      <div className="ka-hero-copy" onFocusCapture={(event) => {
        // Finish once so changing focus cannot restart a phrase's entrance.
        for (const animation of event.currentTarget.getAnimations({ subtree: true })) {
          if (["ka-hero-phrase-arrive", "ka-hero-block-arrive"].includes((animation as CSSAnimation).animationName)) animation.finish();
        }
      }}>{children}</div>
      </div>
      <div className="ka-hero-preview-scroll"><div className="ka-hero-library">{preview}</div></div>
      {!reduceMotion && <HeroFlightLayer layout={layout} distance={distance} />}
      <div className="ka-hero-fade" aria-hidden="true" />
    </section>
    </>
  );
}

const views = [
  { id: "library", recording: "library-demo" },
  { id: "collections", recording: "collections-demo" },
  { id: "tags", recording: "tags-demo" },
  { id: "search", recording: "search-demo" },
] as const;

const twoDigits = (value: number) => String(value).padStart(2, "0");

export function FeatureGallery({ panels }: { panels: ReactNode[] }) {
  const t = useTranslations("AboutGallery");
  const [selected, selectView] = useState(0);
  const name = (index: number) => t(`views.${views[index].id}.name`);

  // Keep recordings mounted so a slide can reverse without remounting media.
  return <div className="ka-gallery">
    <p className="ka-gallery-hint">{t("hint")}</p>
    {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button */}
    <div className="ka-gallery-tabs" role="group" aria-label={t("tabsLabel")}>{views.map((view, index) => <button key={view.id} type="button" aria-pressed={selected === index} aria-controls="ka-gallery-panel" onClick={() => selectView(index)}><PlayIcon /><span>{name(index)}</span></button>)}</div>
    <div className="ka-gallery-window" id="ka-gallery-panel" role="region" aria-label={name(selected)}>
      {panels.map((panel, index) => <div key={views[index].id} className="ka-gallery-content" aria-hidden={selected !== index} inert={selected !== index} style={{ "--demo-offset": `${index < selected ? -105 : 105}%` } as CSSProperties}><RecordedDemo active={selected === index} name={name(index)} src={`/marketing/${views[index].recording}`} onComplete={() => selectView(current => current === index ? (index + 1) % views.length : current)} poster={panel} /></div>)}
    </div>
    {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button */}
    <div className="ka-gallery-foot"><span>{twoDigits(selected + 1)} / {twoDigits(views.length)}</span><p role="status">{t(`views.${views[selected].id}.caption`)}</p><div><button type="button" aria-label={t("previous")} onClick={() => selectView((selected + views.length - 1) % views.length)}><ArrowLeftIcon className="size-5" /></button><button type="button" aria-label={t("next")} onClick={() => selectView((selected + 1) % views.length)}><ArrowRightIcon className="size-5" /></button></div></div>
  </div>;
}

function StackCard({ children, index, progress }: { children: ReactNode; index: number; progress: MotionValue<number> }) {
  const reduceMotion = useSyncExternalStore(subscribeReducedMotion, reducedMotionPreference, () => false);
  const scale = useTransform(progress, [index / 3, 1], [1, 1 - (2 - index) * .05]);
  // Match each sticky offset with its remaining stack depth so all three edges
  // stay separated when the cards reach their container's bottom boundary.
  const position = { "--stack-top": `${SCENE.stackTop + index * SCENE.stackStep}px`, "--stack-gap": `${(2 - index) * SCENE.stackStep}px` } as CSSProperties;
  // eslint-disable-next-line shadcn/no-inline-styles -- Stack position and scroll-linked scale are computed per card.
  return <div className="ka-stack-card" style={position}><motion.div className="ka-stack-surface" style={{ scale: reduceMotion ? 1 : scale }}>{children}</motion.div></div>;
}

export function FeatureStack({ children }: { children: ReactNode[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: [`start ${SCENE.stackTop}px`, `end ${SCENE.cardBottom}px`] });
  return <div ref={ref} className="ka-stack">{children.map((child, index) => <StackCard key={index} index={index} progress={scrollYProgress}>{child}</StackCard>)}</div>;
}
