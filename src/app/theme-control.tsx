"use client";

import { useSyncExternalStore } from "react";
import { Tooltip } from "@/components/ui/tooltip";
import {
  getServerThemeSnapshot,
  getThemeSnapshot,
  setThemePreference,
  subscribeToTheme,
} from "./theme-preference";
import { DarkThemeIcon, LightThemeIcon } from "@/components/ui/icons";
import { buttonClassName, iconButtonClassName } from "@/components/ui/button";
import { useTranslations } from "@/i18n/use-translations";

/**
 * Toggle between the light and dark theme; saves the choice on this device.
 *
 * @import import { ThemeControl } from "@/app/theme-control";
 */
export function ThemeControl({ compact = false }: { compact?: boolean }) {
  const theme = useSyncExternalStore(subscribeToTheme, getThemeSnapshot, getServerThemeSnapshot);
  const dark = theme === "dark";
  const t = useTranslations("ThemeControl");

  return (
    <Tooltip content={t(dark ? "switchToLight" : "switchToDark")}>
      <button
        type="button"
        aria-label={t("label")}
        aria-pressed={dark}
        className={compact ? iconButtonClassName({ size: "lg", className: "theme-control" }) : buttonClassName({ size: "lg", className: "theme-control" })}
        onClick={() => setThemePreference(dark ? "light" : "dark")}
      >
        {dark ? <LightThemeIcon /> : <DarkThemeIcon />}
        <span className={compact ? "sr-only" : undefined}>{t(dark ? "dark" : "light")}</span>
      </button>
    </Tooltip>
  );
}
