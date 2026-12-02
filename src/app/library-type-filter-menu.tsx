"use client";

import { Fragment, useId, type ReactNode } from "react";
import { Select } from "@/components/ui/primitives/select";
import { TooltipContent, TooltipPrimitive } from "@/components/ui/primitives/tooltip";
import { ScrollArea } from "@/components/ui/primitives/scroll-area";
import { MenuHoverList } from "@/components/ui/primitives/menu-hover-list";
import { parseLibraryType, selectedLibraryTypes, type LibraryTypeFilter, type LibraryTypeSelection } from "@/domain/library-view";
import type { LibrarySidebarCounts } from "./library-sidebar-counts";
import {
  ImageIcon,
  FilterIcon,
  LinkIcon,
  NoteIcon,
  PdfIcon,
  VideoIcon,
  CheckIcon,
} from "@/components/ui/primitives/icons";
import { iconButtonClassName } from "@/components/ui/primitives/button";
import { menuItemClassName } from "@/components/ui/primitives/menu-item";
import { useTranslations } from "@/i18n/use-translations";
import { useLibraryTypeLabel } from "./use-library-type-label";

type MenuValue = LibraryTypeFilter | "all";

type Props = {
  value: LibraryTypeSelection;
  counts: LibrarySidebarCounts;
  loading?: boolean;
  onChange: (type: LibraryTypeSelection) => void;
};

export function LibraryTypeFilterMenu({
  value,
  counts,
  loading = false,
  onChange,
}: Props) {
  const tooltipId = useId();
  const selected = selectedLibraryTypes(value);
  const t = useTranslations("LibraryTypes");
  const common = useTranslations("Common");
  const typeLabel = useLibraryTypeLabel();
  const valueLabel = typeLabel(value) ?? t("all");
  const label = common("labelValue", { label: t("filter"), value: valueLabel });
  const count = (value: number) => (loading ? undefined : value);
  const options: {
    value: MenuValue;
    label: string;
    icon: ReactNode;
    count?: number;
  }[] = [
    {
      value: "all",
      label: t("all"),
      icon: <FilterIcon />,
      count: count(counts.all),
    },
    {
      value: "image",
      label: t("image"),
      icon: <ImageIcon />,
      count: count(counts.byType.image),
    },
    {
      value: "video",
      label: t("video"),
      icon: <VideoIcon />,
      count: count(counts.byType.video),
    },
    {
      value: "link",
      label: t("link"),
      icon: <LinkIcon />,
      count: count(counts.byType.link),
    },
    {
      value: "note",
      label: t("note"),
      icon: <NoteIcon />,
      count: count(counts.byType.note + counts.byType.document - counts.pdfDocuments),
    },
    { value: "document", label: t("document"), icon: <PdfIcon />, count: count(counts.byType.document) },
  ];

  return (
    <TooltipPrimitive.Root>
      <Select.Root<MenuValue, true>
        multiple
        value={selected.length ? selected : ["all"]}
        onValueChange={(next) => onChange(next.includes("all") && selected.length ? null : parseLibraryType(next.filter(type => type !== "all").join(",")))}
      >
        <Select.Trigger
          render={<TooltipPrimitive.Trigger delay={350} />}
          aria-label={label}
          aria-describedby={tooltipId}
          // eslint-disable-next-line keepall/button-class -- with two or more types chosen the trigger widens to show each type glyph
          className={iconButtonClassName({ size: "lg", className: `${selected.length > 1 ? "w-auto gap-2 px-3" : ""} ${selected.length ? "ui-selected" : ""}` })}
        >
          {selected.length ? options.filter(option => option.value !== "all" && selected.includes(option.value)).map(option => <Fragment key={option.value}>{option.icon}</Fragment>) : <FilterIcon />}
          <span className="sr-only">{valueLabel}</span>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner align="end" alignItemWithTrigger={false} sideOffset={8} collisionPadding={8} positionMethod="fixed" className="z-[90] data-[anchor-hidden]:invisible">
            <Select.Popup className="shell-select-popup flex max-h-[min(24rem,var(--available-height))] min-w-[max(12rem,var(--anchor-width))] max-w-[calc(100vw-1rem)] flex-col overflow-hidden">
              <ScrollArea className="flex min-h-0 flex-col" viewportClassName="min-h-0 flex-1">
                <Select.List aria-label={t("filter")}>
                  <MenuHoverList>
                    {options.map(option => <Select.Item key={option.value} value={option.value} label={option.label} className={menuItemClassName({ className: "shell-select-option" })}>
                      {option.icon}
                      <Select.ItemText className="flex-1 whitespace-nowrap">{option.label}</Select.ItemText>
                      {option.count !== undefined ? <span className="ps-2 text-xs tabular-nums text-text-secondary">{option.count}</span> : null}
                      <span aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center"><Select.ItemIndicator><CheckIcon className="size-4" /></Select.ItemIndicator></span>
                    </Select.Item>)}
                  </MenuHoverList>
                </Select.List>
              </ScrollArea>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      <TooltipContent id={tooltipId} collisionPadding={8}>{label}</TooltipContent>
    </TooltipPrimitive.Root>
  );
}
