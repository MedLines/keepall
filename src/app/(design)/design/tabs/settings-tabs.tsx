"use client";

import { BackupIcon, DeviceIcon, SettingsIcon } from "@/components/ui/icons";
import { Tabs } from "@/components/ui/tabs";
import { useTranslations } from "@/i18n/use-translations";

const SECTIONS = [
  { value: "general", icon: SettingsIcon },
  { value: "storage", icon: DeviceIcon },
  { value: "backup", icon: BackupIcon },
] as const;

/** Live Tabs as Settings builds them (keepall-design-system skill), across or stacked beside the panel, with or without icons. */
export function SettingsTabs({ orientation = "horizontal", icons = true }: { orientation?: "horizontal" | "vertical"; icons?: boolean }) {
  const t = useTranslations("SiteDesign");
  const vertical = orientation === "vertical";
  return (
    <Tabs.Root defaultValue="general" orientation={orientation} className={vertical ? "grid w-full max-w-xl gap-4 sm:grid-cols-[11rem_minmax(0,1fr)]" : "flex w-full max-w-xl flex-col gap-4"}>
      <Tabs.List aria-label={t("tabs.listLabel")} activateOnFocus className={`settings-tab-list relative isolate gap-1 ${vertical ? "flex flex-col" : "grid grid-cols-3"}`}>
        {SECTIONS.map(({ value, icon: Icon }) => (
          <Tabs.Tab key={value} value={value} className={`settings-tab relative z-10 flex min-h-11 items-center gap-2 border border-transparent px-3 py-2 text-sm font-medium text-text-secondary hover:text-text-primary data-[active]:text-text-primary ${vertical ? "justify-start" : "justify-center"}`}>
            {icons ? <Icon /> : null}<span>{t(`tabs.${value}`)}</span>
          </Tabs.Tab>
        ))}
        <Tabs.Indicator renderBeforeHydration className="settings-tab-indicator" />
      </Tabs.List>
      {SECTIONS.map(({ value }) => (
        <Tabs.Panel key={value} value={value} className="rounded-panel border border-border-control bg-bg-canvas p-4 text-sm leading-relaxed text-text-secondary">
          {t(`tabs.${value}Panel`)}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
