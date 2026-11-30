"use client";

import { useEffect, useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button, buttonClassName, IconButton } from "@/components/ui/button";
import { ArrowRightIcon, DarkThemeIcon, LightThemeIcon, LogoIcon, PanelIcon, SearchIcon } from "@/components/ui/icons";
import { ScrollPanel } from "@/components/ui/scroll-panel";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SideDrawer } from "@/components/ui/side-drawer";
import { useTranslations } from "@/i18n/use-translations";
import { DESIGN_GROUPS, DESIGN_PAGES, type DesignPage } from "@/app/design-site";
import { getServerThemeSnapshot, getThemeSnapshot, setThemePreference, subscribeToTheme, type ThemePreference } from "@/app/theme-preference";
import { WEBSITE_ORIGIN } from "@/app/website-routes";
import { DesignLink, useOnDesignHost } from "./design-link";
import { DesignSearch, SEARCH_TRIGGER_ATTRIBUTE, takeSearchFocusRequest, visibleSearchTrigger } from "./design-search";

/**
 * The design site's frame: the sidebar (a drawer below 1024px), ⌘K search, the theme switch and the
 * link back to Keepall. `current` is the page's slug, passed down rather than read from the URL, which
 * differs between the two hosts.
 */
export function DesignChrome({ current, children }: { current: string; children: ReactNode }) {
  const t = useTranslations("SiteDesign");
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // A page opened from search replaces this frame; put focus back on the search trigger it came from.
  useEffect(() => {
    if (takeSearchFocusRequest()) visibleSearchTrigger()?.focus();
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setDrawerOpen(false);
        setSearchOpen((open) => !open);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[16rem_minmax(0,1fr)]">
      <a href="#design-content" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[90] focus:rounded-panel focus:bg-bg-surface focus:px-4 focus:py-2">{t("skipToContent")}</a>
      <div className="hidden border-e border-border-control bg-bg-shell lg:block">
        <aside className="sticky top-0 flex h-dvh flex-col">
          <div className="flex flex-col gap-4 px-4 pb-3 pt-5">
            <Brand />
            <SearchTrigger onOpen={() => setSearchOpen(true)} />
          </div>
          <ScrollPanel className="flex min-h-0 flex-1 flex-col" viewportClassName="scroll-fade min-h-0 flex-1 overscroll-contain" contentClassName="px-3 pb-6">
            <nav aria-label={t("navLabel")}>
              <Navigation current={current} />
            </nav>
          </ScrollPanel>
          <SidebarFooter />
        </aside>
      </div>
      <div className="min-w-0">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-border-control bg-bg-canvas px-4 lg:hidden">
          <Brand />
          <div className="flex items-center gap-2">
            <IconButton size="md" variant="ghost" aria-label={t("search")} aria-keyshortcuts="Meta+K Control+K" onClick={() => setSearchOpen(true)} {...{ [SEARCH_TRIGGER_ATTRIBUTE]: "" }}><SearchIcon /></IconButton>
            <IconButton size="md" aria-label={t("openNavigation")} aria-expanded={drawerOpen} onClick={() => setDrawerOpen(true)}><PanelIcon /></IconButton>
          </div>
        </header>
        {children}
      </div>
      <SideDrawer open={drawerOpen} onOpenChange={setDrawerOpen} side="left" title={t("navigationTitle")} widthClassName="w-[min(20rem,100vw)]">
        <ScrollPanel className="flex min-h-0 flex-1 flex-col" viewportClassName="scroll-fade min-h-0 flex-1 overscroll-contain" contentClassName="px-3 pb-6">
          <nav aria-label={t("navLabel")}>
            <Navigation current={current} onNavigate={() => setDrawerOpen(false)} />
          </nav>
        </ScrollPanel>
        <SidebarFooter />
      </SideDrawer>
      <DesignSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}

function Brand() {
  const t = useTranslations("SiteDesign");
  return (
    <DesignLink slug="" className="keepall-logo-link flex w-fit items-center gap-1 text-lg font-semibold tracking-heading" aria-label={t("homeLabel")}>
      <LogoIcon className="size-8" />
      <span>keepall</span>
      <span className="ms-1 text-text-secondary">{t("brandSuffix")}</span>
    </DesignLink>
  );
}

function SearchTrigger({ onOpen }: { onOpen: () => void }) {
  const t = useTranslations("SiteDesign");
  return (
    <Button size="sm" onClick={onOpen} className="w-full" aria-keyshortcuts="Meta+K Control+K" {...{ [SEARCH_TRIGGER_ATTRIBUTE]: "" }}>
      <SearchIcon />
      <span className="flex-1 text-start">{t("search")}</span>
      <kbd aria-hidden="true" className="font-sans">{t("searchShortcut")}</kbd>
    </Button>
  );
}

function Navigation({ current, onNavigate }: { current: string; onNavigate?: () => void }) {
  const t = useTranslations("SiteDesign");
  const intro = DESIGN_PAGES.filter((entry) => entry.group === null);
  const id = useId();
  return (
    <div className="flex flex-col gap-5">
      <ul className="flex flex-col gap-0.5">
        {intro.map((entry) => <NavRow key={entry.slug} entry={entry} current={current} onNavigate={onNavigate} />)}
      </ul>
      {DESIGN_GROUPS.map((group) => (
        <div key={group}>
          {/* A list label, not a heading: the sidebar comes before the page's h1. */}
          <p id={`${id}-${group}`} className="px-3 pb-1.5 text-xs font-medium text-text-secondary">{t(`groups.${group}`)}</p>
          <ul aria-labelledby={`${id}-${group}`} className="flex flex-col gap-0.5">
            {DESIGN_PAGES.filter((entry) => entry.group === group).map((entry) => <NavRow key={entry.slug} entry={entry} current={current} onNavigate={onNavigate} />)}
          </ul>
        </div>
      ))}
    </div>
  );
}

const ROW = "control-squircle flex min-h-8 items-center gap-2 px-3 py-1 text-sm";

function NavRow({ entry, current, onNavigate }: { entry: DesignPage; current: string; onNavigate?: () => void }) {
  const t = useTranslations("SiteDesign");
  const name = t(`pages.${entry.name}`);
  if (!entry.built) {
    return (
      <li className={`${ROW} text-text-secondary`}>
        <span className="sr-only">{t("soonPage", { page: name })}</span>
        <span aria-hidden="true" className="flex-1 truncate opacity-(--opacity-disabled)">{name}</span>
        <span aria-hidden="true" className="text-2xs opacity-(--opacity-disabled)">{t("soon")}</span>
      </li>
    );
  }
  const active = entry.slug === current;
  return (
    <li>
      <DesignLink
        slug={entry.slug}
        aria-current={active ? "page" : undefined}
        onClick={onNavigate}
        className={`${ROW} ${active ? "bg-bg-raised font-medium text-text-primary" : "text-text-secondary hover:bg-bg-active hover:text-text-primary"}`}
      >
        {name}
      </DesignLink>
    </li>
  );
}

function SidebarFooter() {
  const t = useTranslations("SiteDesign");
  const theme = useSyncExternalStore(subscribeToTheme, getThemeSnapshot, getServerThemeSnapshot);
  const onDesignHost = useOnDesignHost();
  return (
    <div className="flex flex-col gap-3 border-t border-border-control px-4 py-4">
      <SegmentedControl<ThemePreference>
        label={t("theme")}
        value={theme}
        onChange={setThemePreference}
        choices={[
          { value: "light", label: t("themeLight"), icon: <LightThemeIcon className="size-4" /> },
          { value: "dark", label: t("themeDark"), icon: <DarkThemeIcon className="size-4" /> },
        ]}
      />
      <a href={onDesignHost ? `${WEBSITE_ORIGIN}/` : "/"} className={buttonClassName({ variant: "ghost", size: "sm", className: "w-full justify-between" })}>
        <span>{t("openKeepall")}</span>
        <ArrowRightIcon />
      </a>
    </div>
  );
}
