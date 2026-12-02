"use client";

import { AgentIcon, BackupIcon, GridIcon, SettingsIcon } from "@/components/ui/primitives/icons";
import { Tabs } from "@/components/ui/primitives/tabs";
import { useTranslations } from "@/i18n/use-translations";
import { useDesignTranslations } from "@/i18n/design";

const SECTIONS = [
  { value: "general", icon: SettingsIcon },
  { value: "storage", icon: BackupIcon },
  { value: "installation", icon: GridIcon },
  { value: "agents", icon: AgentIcon },
] as const;

/**
 * The Settings tabs ((app)/settings/settings-tabs.tsx) with their sections, labels and classes. The app picks the
 * layout by screen width and keeps the section in the URL; here `orientation` fixes it, and the tab is local.
 * Vertical is the medium-screen column with icons; horizontal is the phone's row of labels.
 */
export function SettingsTabs({ orientation = "vertical" }: { orientation?: "horizontal" | "vertical" }) {
  const t = useTranslations("SettingsPage");
  const site = useDesignTranslations();
  const vertical = orientation === "vertical";
  return (
    <Tabs.Root defaultValue="general" orientation={orientation}
      className={`grid w-full items-start gap-3 ${vertical ? "max-w-2xl grid-cols-[14rem_minmax(0,1fr)] gap-x-6 gap-y-0" : "max-w-sm"}`}>
      <div className={vertical ? "self-stretch border-e border-border-control pe-4" : "border-b border-border-control py-3"}>
        <Tabs.List aria-label={t("tabsLabel")} activateOnFocus className={`settings-tab-list relative isolate gap-1 ${vertical ? "flex flex-col" : "grid grid-cols-3"}`}>
          {SECTIONS.map(({ value, icon: Icon }) => (
            <Tabs.Tab key={value} value={value}
              className={`settings-tab relative z-10 flex min-h-11 items-center gap-2 border border-transparent py-2 font-medium text-text-secondary hover:text-text-primary data-[active]:text-text-primary ${vertical ? "-ms-[calc(var(--spacing)*3+1px)] justify-start px-3 text-start text-sm" : "justify-center px-2 text-center text-xs sm:text-sm"}`}>
              {vertical ? <Icon className="size-4 shrink-0" /> : null}
              <span className={vertical ? "whitespace-nowrap" : undefined}>{t(`tabs.${value}`)}</span>
            </Tabs.Tab>
          ))}
          <Tabs.Indicator renderBeforeHydration className="settings-tab-indicator" />
        </Tabs.List>
      </div>
      <div className="min-w-0">
        {SECTIONS.map(({ value }) => (
          <Tabs.Panel key={value} value={value} className="settings-panel rounded-panel border border-border-control bg-bg-canvas p-4 text-sm leading-relaxed text-text-secondary">
            {site("tabs.panel", { section: t(`tabs.${value}`) })}
          </Tabs.Panel>
        ))}
      </div>
    </Tabs.Root>
  );
}
