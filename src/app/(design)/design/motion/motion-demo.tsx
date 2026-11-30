"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { uiMotion } from "@/components/ui/motion-tokens";

export type MotionTier = keyof typeof uiMotion;

/**
 * One uiMotion tier, live: Play moves a dot across its track with the tier's spring, and again brings it
 * back with the tier's quicker exit. With reduced motion on, the dot jumps and fades in instead.
 */
export function MotionDemo({ tier, playLabel }: { tier: MotionTier; playLabel: string }) {
  const [moved, setMoved] = useState(false);
  const reduce = useReducedMotion();
  const { type, duration, bounce, exit } = uiMotion[tier];
  const transition = { type, bounce, duration: moved ? duration : exit.duration };
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div aria-hidden="true" className={`flex h-12 w-full rounded-control-xl bg-bg-raised p-1.5 ${moved ? "justify-end" : "justify-start"}`}>
        <motion.span
          key={reduce ? String(moved) : "dot"}
          layout={!reduce}
          initial={reduce ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={transition}
          className="block size-9 rounded-full bg-action-primary shadow-action-primary"
        />
      </div>
      <Button size="sm" onClick={() => setMoved((value) => !value)}>{playLabel}</Button>
    </div>
  );
}
