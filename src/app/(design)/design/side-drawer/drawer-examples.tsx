"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "@/i18n/use-translations";
import { ItemOrganizerDrawer } from "@/app/item-organizer-drawer";
import { InlineLayer } from "../inline-layer";

const COLLECTIONS = ["reading", "recipes", "trips"] as const;
const TAGS = ["coast", "weekend"] as const;

/** The real item organizer drawer (item-organizer-drawer.tsx) on invented collections and tags, keeping its own changes. */
function Organizer({ open, onOpenChange, side = "right", disabled = false, container }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side?: "left" | "right";
  disabled?: boolean;
  container?: HTMLElement;
}) {
  const t = useTranslations("SiteDesign");
  const names = { reading: t("samples.collectionOne"), recipes: t("samples.collectionTwo"), trips: t("samples.collectionThree") };
  const suggestions = COLLECTIONS.map((id) => ({ id, name: names[id] }));
  const [collection, setCollection] = useState<string | null>(names.reading);
  const [tags, setTags] = useState<string[]>([t("samples.tagOne")]);
  const tagSuggestions = [t("samples.tagOne"), t("samples.tagTwo")].map((name, index) => ({ id: TAGS[index], name }));
  return (
    <ItemOrganizerDrawer open={open} onOpenChange={onOpenChange} side={side} container={container}
      itemTitle={t("samples.title")}
      tags={tags.map((name) => ({ id: name, name }))}
      collections={collection ? [{ id: collection, name: collection }] : []}
      tagSuggestions={tagSuggestions} collectionSuggestions={suggestions}
      disabled={disabled} pendingTag={false} pendingCollection={false} tagError={null} collectionError={null}
      onAddTag={(name) => setTags((current) => current.includes(name) ? current : [...current, name])}
      onRemoveTag={(id) => setTags((current) => current.filter((name) => name !== id))}
      onMoveToCollection={setCollection}
      onMoveToUnsorted={() => setCollection(null)} />
  );
}

/** A button that opens the organizer drawer from one edge, as an item's Organize action does. */
export function OrganizerDrawerDemo({ side = "right" }: { side?: "left" | "right" }) {
  const t = useTranslations("SiteDesign");
  const [open, setOpen] = useState(false);
  return <>
    <Button onClick={() => setOpen(true)}>{t("sideDrawer.open")}</Button>
    <Organizer open={open} onOpenChange={setOpen} side={side} />
  </>;
}

const keepOpen = () => {};

/**
 * The organizer drawer held open in place: portalled into an InlineLayer, not modal, inert. With a container the
 * popup takes the box's height, so the box is tall enough for the whole drawer, Done included, without its body
 * scrolling. `disabled` is the drawer while a change saves.
 */
export function DrawerHeldOpen({ disabled = false, className = "h-160 max-sm:h-172" }: { disabled?: boolean; className?: string }) {
  return (
    <InlineLayer className={`rounded-panel border border-border-control bg-bg-shell ${className}`}>
      {(container) => <Organizer open onOpenChange={keepOpen} container={container} disabled={disabled} />}
    </InlineLayer>
  );
}
