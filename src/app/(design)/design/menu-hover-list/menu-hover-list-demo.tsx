"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClassName } from "@/components/ui/button";
import { CheckIcon, ChevronDownIcon } from "@/components/ui/icons";
import { MenuHoverList } from "@/components/ui/menu-hover-list";
import { menuItemClassName } from "@/components/ui/menu-item";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select } from "@/components/ui/select";
import { useTranslations } from "@/i18n/use-translations";
import { ShellTopMenu } from "@/app/shell-top-menu";
import { IN_PLACE, InlineLayer } from "../inline-layer";

type Sort = "newest" | "oldest" | "title" | "edited";

/** The top bar's sort select (ShellTopMenu, built on MenuHoverList) with text options. Every value is invented. */
export function SortSelectDemo() {
  const t = useTranslations("SiteDesign");
  const [value, setValue] = useState<Sort>("newest");
  return (
    <ShellTopMenu<Sort>
      ariaLabel={t("menuHoverList.sortLabel")}
      value={value}
      onChange={setValue}
      options={[
        { value: "newest", label: t("menuHoverList.newest") },
        { value: "oldest", label: t("menuHoverList.oldest") },
        { value: "title", label: t("menuHoverList.titleOrder") },
        { value: "edited", label: t("menuHoverList.edited") },
      ]}
    />
  );
}

/** The same select as a settings row's 44px control (ShellTopMenu's "control" variant). Every value is invented. */
export function ControlSelectDemo() {
  const t = useTranslations("SiteDesign");
  const [value, setValue] = useState<Sort>("edited");
  return (
    <ShellTopMenu<Sort>
      variant="control"
      ariaLabel={t("menuHoverList.sortLabel")}
      value={value}
      onChange={setValue}
      options={[
        { value: "newest", label: t("menuHoverList.newest") },
        { value: "oldest", label: t("menuHoverList.oldest") },
        { value: "title", label: t("menuHoverList.titleOrder") },
        { value: "edited", label: t("menuHoverList.edited") },
      ]}
    />
  );
}

const noop = () => {};

/**
 * The sort select held open in place (InlineLayer): Select with MenuHoverList in the Select assembly
 * ShellTopMenu uses (ShellTopMenu can't be held open). Opening highlights the selected row, so the list draws
 * its gliding highlight under it.
 */
export function HoverListOpenLook({ selected }: { selected: Sort }) {
  const t = useTranslations("SiteDesign");
  // Opening scrolls the selected row into view, which would scroll the page to a box below the fold, so the
  // select opens once the whole box is on screen.
  const box = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const element = box.current;
    if (!element || typeof IntersectionObserver === "undefined") { setInView(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) { setInView(true); observer.disconnect(); }
    }, { threshold: 1 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const options: { value: Sort; label: string }[] = [
    { value: "newest", label: t("menuHoverList.newest") },
    { value: "oldest", label: t("menuHoverList.oldest") },
    { value: "title", label: t("menuHoverList.titleOrder") },
    { value: "edited", label: t("menuHoverList.edited") },
  ];
  return (
    <div ref={box} className="w-full">
      <InlineLayer className="h-64" measuredTrigger>
        {(container) => (
          <Select.Root<Sort> open={inView} onOpenChange={noop} value={selected} items={options} modal={false}>
            <div className="flex justify-center pt-4">
              <Select.Trigger tabIndex={-1} className={buttonClassName()} aria-label={t("menuHoverList.sortLabel")}>
                <Select.Value />
                <ChevronDownIcon className="text-text-secondary" />
              </Select.Trigger>
            </div>
            <div inert className="contents">
              <Select.Portal container={container}>
                <Select.Positioner align="center" alignItemWithTrigger={false} sideOffset={8} collisionPadding={8} collisionAvoidance={IN_PLACE} className="z-[90]">
                  <Select.Popup className="shell-select-popup flex min-w-[max(9rem,var(--anchor-width))] flex-col overflow-hidden">
                    <ScrollArea className="flex min-h-0 flex-col" viewportClassName="min-h-0 flex-1">
                      <Select.List aria-label={t("menuHoverList.sortLabel")}>
                        <MenuHoverList>
                          {options.map((option) => (
                            <Select.Item key={option.value} value={option.value} label={option.label}
                              className={menuItemClassName({ className: `shell-select-option ${option.value === selected ? "font-medium" : ""}` })}>
                              <Select.ItemText className="min-w-0 flex-1">{option.label}</Select.ItemText>
                              <Select.ItemIndicator><CheckIcon /></Select.ItemIndicator>
                            </Select.Item>
                          ))}
                        </MenuHoverList>
                      </Select.List>
                    </ScrollArea>
                  </Select.Popup>
                </Select.Positioner>
              </Select.Portal>
            </div>
          </Select.Root>
        )}
      </InlineLayer>
    </div>
  );
}
