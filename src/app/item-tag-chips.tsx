"use client";

import { useState } from "react";
import { useTranslations } from "@/i18n/use-translations";

type TagChip = { id: string; name: string };

// Symbols, not words: the buttons' aria-labels say what they do.
const CONFIRM_MARK = "✓";
const REMOVE_MARK = "×";

type Props = {
  tags: TagChip[];
  mutationBusy: boolean;
  onBrowseTag: (tagId: string) => void;
  onRemoveTag: (tagId: string) => void;
  className?: string;
};

export function ItemTagChips({
  tags,
  mutationBusy,
  onBrowseTag,
  onRemoveTag,
  className = "flex flex-wrap gap-1.5",
}: Props) {
  const t = useTranslations("ItemTagChips");
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);

  if (tags.length === 0) {
    return null;
  }

  return (
    <ul className={className} aria-label={t("tags")}>
      {tags.map((tag) => {
        const confirming = pendingRemoveId === tag.id;
        return (
          <li
            key={tag.id}
            className="control-squircle inline-flex min-w-0 max-w-full items-center bg-bg-raised text-xs text-text-secondary"
          >
            {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- a segment of a joined tag chip, not a standalone button */}
            <button
              type="button"
              title={tag.name}
              className="min-h-8 min-w-0 truncate px-2 text-start transition-colors hover:text-text-primary"
              onClick={() => {
                setPendingRemoveId(null);
                onBrowseTag(tag.id);
              }}
            >
              {tag.name}
            </button>
            {confirming ? (
              // oxlint-disable-next-line design-system/no-rebuilt-primitives -- a segment of a joined tag chip, not a standalone button
              <button
                type="button"
                className="min-h-8 shrink-0 border-s border-border-edge px-2 font-medium text-text-primary transition-colors hover:bg-bg-raised"
                aria-label={t("confirmRemove", { name: tag.name })}
                disabled={mutationBusy}
                onClick={() => {
                  onRemoveTag(tag.id);
                  setPendingRemoveId(null);
                }}
              >
                {CONFIRM_MARK}
              </button>
            ) : (
              // oxlint-disable-next-line design-system/no-rebuilt-primitives -- a segment of a joined tag chip, not a standalone button
              <button
                type="button"
                className="min-h-8 shrink-0 border-s border-border-edge px-2 transition-colors hover:bg-bg-raised"
                aria-label={t("remove", { name: tag.name })}
                disabled={mutationBusy}
                onClick={() => setPendingRemoveId(tag.id)}
              >
                {REMOVE_MARK}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
