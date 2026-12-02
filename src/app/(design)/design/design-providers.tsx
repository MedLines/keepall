"use client";

import type { ReactNode } from "react";
import { DirectionProvider } from "@/components/ui/primitives/direction-provider";
import { MotionProvider } from "@/components/ui/primitives/motion-provider";
import { LanguageOverrideContext } from "@/i18n/use-translations";

/**
 * The design site renders in English, left to right, whatever language the device prefers: its text is
 * reference material for the system, not a translated website page yet.
 */
export function DesignProviders({ children }: { children: ReactNode }) {
  return (
    <LanguageOverrideContext value="en">
      <DirectionProvider direction="ltr">
        <MotionProvider>{children}</MotionProvider>
      </DirectionProvider>
    </LanguageOverrideContext>
  );
}
