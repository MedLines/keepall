"use client";

import { useEffect, useState } from "react";
import { buttonClassName, type ButtonSize } from "@/components/ui/button";
import { CheckIcon, ChevronDownIcon } from "@/components/ui/icons";
import { MenuHoverList } from "@/components/ui/menu-hover-list";
import { menuItemClassName } from "@/components/ui/menu-item";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select } from "@/components/ui/select";
import { useTranslations } from "@/i18n/use-translations";

const VALUES = ["newest", "oldest", "title", "edited"] as const;
type SortValue = (typeof VALUES)[number];

/** Held open in the page flow, the popup keeps its side instead of flipping near the viewport edge. */
const HOLD_SIDE = { side: "none", align: "none" } as const;

function useOptions() {
  const t = useTranslations("SiteDesign");
  return VALUES.map((value) => ({ value, label: t(`select.${value}`) }));
}

/** A live, labelled sort Select built from the full assembly (keepall-design-system skill), at a button size. */
export function SortSelect({ size = "md", defaultValue = "newest", disabled = false, open, container }: {
  size?: Exclude<ButtonSize, "xs">;
  defaultValue?: SortValue;
  disabled?: boolean;
  /** Holds the popup open, for SelectSpecimen. */
  open?: boolean;
  /** Where the popup is portalled; the body by default. */
  container?: HTMLElement;
}) {
  const t = useTranslations("SiteDesign");
  const options = useOptions();
  return (
    <Select.Root defaultValue={defaultValue} items={options} disabled={disabled} modal={false} open={open}>
      <div className="grid justify-items-start gap-2 text-sm font-medium text-text-primary">
        <Select.Label>{t("select.sortLabel")}</Select.Label>
        <Select.Trigger className={buttonClassName({ size, className: "min-w-40 justify-between" })}>
          <Select.Value />
          <ChevronDownIcon />
        </Select.Trigger>
      </div>
      <Select.Portal container={container}>
        <Select.Positioner align="start" alignItemWithTrigger={false} sideOffset={8} collisionPadding={8} collisionAvoidance={container ? HOLD_SIDE : undefined} className={container ? undefined : "z-[90]"}>
          <Select.Popup className="shell-select-popup flex min-w-[max(9rem,var(--anchor-width))] flex-col overflow-hidden">
            <ScrollArea className="flex min-h-0 flex-col" viewportClassName="min-h-0 flex-1">
              <Select.List aria-label={t("select.sortLabel")}>
                <MenuHoverList>
                  {options.map((option) => (
                    <Select.Item key={option.value} value={option.value} className={menuItemClassName({ className: "shell-select-option" })}>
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
    </Select.Root>
  );
}

/**
 * The real Select held open for the page: the same assembly as SortSelect, with the popup portalled into
 * this example instead of the body so it sits in the page flow. Inert, so it is a picture, not a control.
 * It opens once the whole example is on screen: an open Select scrolls its chosen item into view, which
 * would otherwise scroll the page on load.
 */
export function SelectSpecimen() {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!container || visible) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) setVisible(true); }, { threshold: 1 });
    observer.observe(container);
    return () => observer.disconnect();
  }, [container, visible]);
  return (
    <div ref={setContainer} inert className="relative h-64 w-full max-w-60">
      {container ? <SortSelect open={visible} container={container} /> : null}
    </div>
  );
}
