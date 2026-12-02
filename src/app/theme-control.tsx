"use client";

import { useSyncExternalStore } from "react";
import { Tooltip } from "@/components/ui/primitives/tooltip";
import {
  getServerThemeSnapshot,
  getThemeSnapshot,
  setThemePreference,
  subscribeToTheme,
} from "./theme-preference";
import { DarkThemeIcon, LightThemeIcon } from "@/components/ui/primitives/icons";
import { Button, IconButton } from "@/components/ui/primitives/button";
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
  const toggle = () => setThemePreference(dark ? "light" : "dark");

  return (
    <Tooltip content={t(dark ? "switchToLight" : "switchToDark")}>
      {compact ? (
        <IconButton size="lg" aria-label={t("label")} aria-pressed={dark} onClick={toggle}>
          {dark ? <LightThemeIcon /> : <DarkThemeIcon />}
          <span className="sr-only">{t(dark ? "dark" : "light")}</span>
        </IconButton>
      ) : (
        <Button size="lg" aria-label={t("label")} aria-pressed={dark} onClick={toggle}>
          {dark ? <LightThemeIcon /> : <DarkThemeIcon />}
          <span>{t(dark ? "dark" : "light")}</span>
        </Button>
      )}
    </Tooltip>
  );
}
