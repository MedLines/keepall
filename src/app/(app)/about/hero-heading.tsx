"use client";

import Image from "next/image";
import { TooltipPrimitive } from "@/components/ui/primitives/tooltip";
import { useId, useRef, type PointerEvent, type ReactNode } from "react";
import { motion, useAnimate, useReducedMotion, useSpring } from "motion/react";
import { useTranslations } from "@/i18n/use-translations";
import { HERO_ICON_ANGLES, type HeroKind } from "./hero-flight";

function HeroWord({ kind, children }: { kind: HeroKind; children: ReactNode }) {
  const t = useTranslations("AboutHero");
  const tooltipId = useId();
  const reduceMotion = useReducedMotion();
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const playing = useRef(false);
  const rotateX = useSpring(0, { stiffness: 260, damping: 22 });
  const rotateY = useSpring(0, { stiffness: 260, damping: 22 });

  function tilt(event: PointerEvent<HTMLButtonElement>) {
    if (reduceMotion || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    rotateX.set((.5 - (event.clientY - box.top) / box.height) * 24);
    rotateY.set(((event.clientX - box.left) / box.width - .5) * 24);
  }

  function settle() {
    rotateX.set(0);
    rotateY.set(0);
  }

  async function play() {
    if (reduceMotion || playing.current) return;
    playing.current = true;
    try {
      await animate(scope.current, kind === "links" || kind === "videos"
        ? { rotateY: [0, 360], y: [0, -12, 0] }
        : { rotateZ: [0, -18, 14, -6, 0], y: [0, -12, 0] },
      { duration: .65, ease: [.22, 1, .36, 1] });
    } finally {
      playing.current = false;
    }
  }

  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger className="ka-hero-word" type="button" aria-describedby={tooltipId} onPointerMove={tilt} onPointerLeave={settle} onPointerCancel={settle} onBlur={settle} onClick={play}>
        {children}
        <span className="ka-hero-toy-anchor" data-hero-icon={kind}>
          {/* eslint-disable-next-line shadcn/no-inline-styles -- Motion values tilt the hero icon with the pointer. */}
          <motion.span className="ka-hero-toy" style={{ rotateX: reduceMotion ? 0 : rotateX, rotateY: reduceMotion ? 0 : rotateY, rotateZ: HERO_ICON_ANGLES[kind] }}>
            <span ref={scope} className="ka-hero-toy-turn">
              <Image src={`/marketing/hero-${kind}.svg`} width={112} height={112} alt="" loading="eager" draggable={false} />
            </span>
          </motion.span>
        </span>
      </TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Positioner side="top" sideOffset={12} className="ka-hero-tooltip-positioner">
          <TooltipPrimitive.Popup id={tooltipId} role="tooltip" className="ka-hero-tooltip">
            {t.rich("toyHint", { motion: kind === "links" || kind === "videos" ? "spin" : "wiggle", word: (chunks) => <span>{chunks}</span> })}
          </TooltipPrimitive.Popup>
        </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}

export function HeroHeading() {
  const t = useTranslations("AboutHero");
  return (
    <TooltipPrimitive.Provider delay={100}>
      <h1 id="ka-title" className="ka-hero-heading">
        {t.rich("heading", {
          phrase: (chunks) => <span className="ka-hero-term ka-hero-phrase">{chunks}</span>,
          links: (chunks) => <HeroWord kind="links">{chunks}</HeroWord>,
          notes: (chunks) => <HeroWord kind="notes">{chunks}</HeroWord>,
          images: (chunks) => <HeroWord kind="images">{chunks}</HeroWord>,
          videos: (chunks) => <HeroWord kind="videos">{chunks}</HeroWord>,
          highlight: (chunks) => <span className="ka-brand-highlight">{chunks}</span>,
          br: () => <br className="ka-hero-heading-break" />,
        })}
      </h1>
    </TooltipPrimitive.Provider>
  );
}
