"use client";

import { useId } from "react";
import type { CollectionDeleteDestination } from "@/persistence/collections";
import { DeleteIcon, InboxIcon } from "@/components/ui/primitives/icons";
import { RadioCard } from "@/components/ui/primitives/radio-card";
import { useTranslations } from "@/i18n/use-translations";

type Props = {
  value: CollectionDeleteDestination;
  busy: boolean;
  onChange: (destination: CollectionDeleteDestination) => void;
};

export function CollectionDeleteOptions({ value, busy, onChange }: Props) {
  const t = useTranslations("CollectionDeleteOptions");
  const name = useId();
  return <fieldset className="flex flex-col gap-2" disabled={busy}>
    <legend className="mb-2 text-sm font-medium text-text-primary">{t("legend")}</legend>
    <div className="grid auto-rows-fr gap-2">
    {([
      ["unsorted", t("unsorted"), t("unsortedDescription")],
      ["trash", t("trash"), t("trashDescription")],
    ] as const).map(([destination, label, description]) => <RadioCard key={destination} className="collection-delete-option text-text-primary" name={name} value={destination} checked={value === destination} onChange={() => onChange(destination)}>
      <span><span className={`flex items-center gap-2 font-medium ${destination === "trash" ? "text-text-danger" : ""}`}>
        {destination === "trash" ? <DeleteIcon className="size-4" /> : <InboxIcon className="size-4" />}{label}
      </span><span className="mt-1 block text-text-secondary">{description}</span></span>
    </RadioCard>)}
    </div>
  </fieldset>;
}
