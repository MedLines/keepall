"use client";

import { Tabs } from "@/components/ui/primitives/tabs";
import { useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { AgentIcon, ArrowRightIcon, BackupIcon, GridIcon, HelpIcon, SettingsIcon } from "@/components/ui/primitives/icons";
import { useShellMobile } from "../../use-shell-mobile";
import { buttonClassName } from "@/components/ui/primitives/button";
import { useTranslations } from "@/i18n/use-translations";
import { useSitePath } from "../../use-site-path";
import { useDocumentTitle } from "../../document-title";

const sections = [
  { value: "general", icon: SettingsIcon },
  { value: "storage", icon: BackupIcon },
  { value: "installation", icon: GridIcon },
  { value: "agents", icon: AgentIcon },
] as const;
type Section = typeof sections[number]["value"];

const hashSections: Record<string, Section> = {
  general: "general", "appearance-heading": "general", "network-heading": "general", "keyboard-shortcuts-heading": "general", "usage-stats-heading": "general",
  storage: "storage", "storage-heading": "storage", "backup-heading": "storage", "import-heading": "storage",
  installation: "installation", "installation-heading": "installation",
  agents: "agents", "agents-review-heading": "agents", "agents-connect-heading": "agents", "agents-changes-heading": "agents", "agents-connected-heading": "agents",
};

function subscribeToSection(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener("popstate", onChange);
  };
}

function currentHash() {
  return window.location.hash.slice(1);
}

export function SettingsTabs({ footer, ...content }: Record<Section, ReactNode> & { footer?: ReactNode }) {
  const hash = useSyncExternalStore(subscribeToSection, currentHash, () => "");
  const section = Object.hasOwn(hashSections, hash) ? hashSections[hash] : "general";
  const mobile = useShellMobile();
  const t = useTranslations("SettingsPage");
  useDocumentTitle([t(`tabs.${section}`), t("title")]);
  const contentRef = useRef<HTMLDivElement>(null);
  const tabListRef = useRef<HTMLDivElement>(null);
  const transitionRef = useRef<ViewTransition | null>(null);
  const requestRef = useRef(0);
  const keyboardRef = useRef(false);
  const openedRef = useRef(false);

  useLayoutEffect(() => () => {
    requestRef.current += 1;
    transitionRef.current?.skipTransition();
  }, []);

  useLayoutEffect(() => {
    const opening = !openedRef.current;
    openedRef.current = true;
    // The page can be scrolled before its scripts are ready; opening it on no particular section must not undo that.
    if (opening && !hash) return;
    const viewport = contentRef.current?.closest<HTMLElement>('[data-slot="scroll-area-viewport"]');
    if (viewport) viewport.scrollTop = 0;
    // Heading links also work when their tab is already active.
    const heading = document.getElementById(hash);
    if (heading && contentRef.current?.contains(heading)) {
      heading.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, [hash]);

  return <Tabs.Root
    value={section}
    orientation={mobile ? "horizontal" : "vertical"}
    onKeyDownCapture={() => { keyboardRef.current = true; }}
    onPointerDownCapture={() => { keyboardRef.current = false; }}
    onValueChange={(value, details) => {
      const request = ++requestRef.current;
      transitionRef.current?.skipTransition();
      const update = () => {
        if (request !== requestRef.current) return;
        window.history.replaceState(window.history.state, "", `#${value}`);
        window.dispatchEvent(new HashChangeEvent("hashchange"));
      };
      const content = contentRef.current;
      if (!content || !document.startViewTransition || keyboardRef.current || details.event instanceof KeyboardEvent) {
        update();
        return;
      }
      content.style.viewTransitionName = "settings-content";
      const forward = sections.findIndex((entry) => entry.value === value) > sections.findIndex((entry) => entry.value === section);
      const reverse = mobile && getComputedStyle(content).direction === "rtl" ? forward : !forward;
      content.style.viewTransitionClass = `settings-${mobile ? "horizontal" : "vertical"}-${reverse ? "back" : "forward"}`;
      const indicator = tabListRef.current?.querySelector<HTMLElement>(".settings-tab-indicator");
      if (indicator) indicator.style.viewTransitionName = "settings-selection";
      const transition = document.startViewTransition(() => flushSync(update));
      transitionRef.current = transition;
      void transition.ready.catch(() => {});
      const cleanup = () => {
        if (transitionRef.current !== transition) return;
        content.style.viewTransitionName = "";
        content.style.viewTransitionClass = "";
        if (indicator) indicator.style.viewTransitionName = "";
        transitionRef.current = null;
      };
      void transition.finished.then(cleanup, cleanup);
    }}
    className="grid items-start gap-3 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-x-6 md:gap-y-0"
  >
    {/* The tab column spans the footer row too: the tabs stick to its top and the Help link to its
        bottom, so at the end of the page the Help link rests on the footer links' row. Tab rows and the
        Help link hang outward by their padding and border (13px), so their icons start on the
        heading's edge. */}
    <div className="contents md:row-span-2 md:flex md:flex-col md:self-stretch">
    <div className="sticky top-0 z-10 border-b border-border-control bg-bg-canvas py-3 md:top-6 md:border-b-0 md:border-e md:py-0 md:pe-4">
      <Tabs.List ref={tabListRef} aria-label={t("tabsLabel")} activateOnFocus className="settings-tab-list relative isolate grid grid-cols-3 gap-1 md:flex md:flex-col">
        {sections.map(({ value, icon: Icon }) => <Tabs.Tab
          key={value}
          value={value}
          onPointerDownCapture={() => {
            if (value !== section || !transitionRef.current) return;
            requestRef.current += 1;
            transitionRef.current.skipTransition();
          }}
          className="settings-tab relative z-10 flex min-h-11 items-center justify-center gap-2 border border-transparent px-2 py-2 text-center text-xs font-medium text-text-secondary hover:text-text-primary data-[active]:text-text-primary sm:text-sm md:-ms-[calc(var(--spacing)*3+1px)] md:justify-start md:px-3 md:text-start"
        >
          <Icon className="hidden size-4 shrink-0 md:block" />
          <span className="md:whitespace-nowrap">{t(`tabs.${value}`)}</span>
        </Tabs.Tab>)}
        <Tabs.Indicator renderBeforeHydration className="settings-tab-indicator" />
      </Tabs.List>
    </div>
      <div className="sticky bottom-6 mt-auto hidden border-e border-transparent pe-4 pt-6 md:block"><HelpLink className="-ms-[calc(var(--spacing)*3+1px)]" /></div>
    </div>
    <div ref={contentRef} data-testid="settings-content" className="min-w-0">
      {sections.map(({ value }) => <Tabs.Panel key={value} value={value} keepMounted hidden={section !== value} aria-hidden={section !== value || undefined} className="settings-panel space-y-4">
        {content[value]}
      </Tabs.Panel>)}
    </div>
    {footer}
    <div className="fixed inset-x-6 bottom-6 z-20 md:hidden"><HelpLink /></div>
  </Tabs.Root>;
}

function HelpLink({ className = "" }: { className?: string }) {
  const t = useTranslations("SettingsPage");
  const sitePath = useSitePath();
  return <Link href={sitePath("/help")} className={buttonClassName({ size: "lg", className: `flex justify-start ${className}` })}>
    <HelpIcon />
    <span>{t("helpAndGuides")}</span>
    <ArrowRightIcon className="ms-auto" />
  </Link>;
}
