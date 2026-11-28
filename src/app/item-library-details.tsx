import Link from "next/link";
import type { ReactNode } from "react";
import { CollectionIcon, HashIcon, ArrowRightIcon, DeleteIcon, EditIcon, LayersIcon } from "./shell-icons";
import { ITEM_DETAILS_CONTROL } from "./item-page-styles";
import { useFormatLocale, useTranslations } from "@/i18n/use-translations";

type Props = {
  label: string;
  summary: { label: string; value: string };
  collections: { id: string; name: string }[];
  tags: { id: string; name: string }[];
  createdAt: number;
  updatedAt?: number;
  sourceFileName?: string;
  className?: string;
  controls?: ReactNode;
  mediaAction?: ReactNode;
  children?: ReactNode;
  onEdit: () => void;
  onOrganize: () => void;
  onDelete: () => void;
  disabled?: boolean;
  editDisabled?: boolean;
  editLabel?: string;
  deleteLabel?: string;
};

const ORGANIZATION_LINK = "inline-flex min-h-9 min-w-0 max-w-full items-center gap-2 rounded-control-xs px-2 py-1 text-sm text-text-primary hover:bg-bg-raised focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-border-focus";

function DateRow({ label, value }: { label: string; value: number }) {
  const date = new Date(value);
  const locale = useFormatLocale();
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <dt className="text-text-secondary">{label}</dt>
      <dd><time dateTime={date.toISOString()}>{date.toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric" })}</time></dd>
    </div>
  );
}

export function ItemLibraryDetails({
  label, summary, collections, tags, createdAt, updatedAt, sourceFileName,
  controls, mediaAction, children, onEdit, onOrganize, onDelete,
  disabled = false, editDisabled = false, editLabel,
  deleteLabel, className = "",
}: Props) {
  const t = useTranslations("ItemLibraryDetails");
  const metadata = (
    <dl className="grid gap-2 text-xs text-text-primary">
      <div className="flex items-baseline justify-between gap-4"><dt className="text-text-secondary">{summary.label}</dt><dd className="min-w-0 text-end">{summary.value}</dd></div>
      <DateRow label={t("saved")} value={createdAt} />
      {updatedAt !== undefined && updatedAt !== createdAt ? <DateRow label={t("lastEdit")} value={updatedAt} /> : null}
      {sourceFileName ? <div className="grid gap-1"><dt className="text-text-secondary">{t("originalFile")}</dt><dd className="break-all" dir="auto">{sourceFileName}</dd></div> : null}
    </dl>
  );

  return (
    <aside aria-label={label} className={`library-panel flex min-w-0 flex-col border border-border-control bg-bg-surface p-5 ${className}`}>
      <div className="shrink-0">
        {metadata}
        <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2 border-t border-border-control pt-3">
          <h3 className="flex min-h-9 items-center text-xs text-text-secondary" title={t("collection")}><CollectionIcon className="size-4" /><span className="sr-only">{t("collection")}</span></h3>
          <div className="flex flex-col items-start">
            {collections.length ? collections.map((collection) => (
              <Link key={collection.id} href={`/?collection=${encodeURIComponent(collection.id)}`} className={`${ORGANIZATION_LINK} group w-full justify-between font-medium`}>
                <span className="min-w-0 break-words" dir="auto">{collection.name}</span><ArrowRightIcon className="size-4 shrink-0 text-text-secondary" />
              </Link>
            )) : <Link href="/?unsorted=1" className={`${ORGANIZATION_LINK} w-full justify-between font-medium`}>{t("unsorted")}<ArrowRightIcon className="size-4 text-text-secondary" /></Link>}
          </div>
          <h3 className="flex min-h-8 items-center text-xs text-text-secondary" title={t("tags")}><HashIcon className="size-4" /><span className="sr-only">{t("tags")}</span></h3>
          <div className="flex max-h-[4.375rem] flex-wrap gap-1.5 overflow-hidden">
            {tags.length ? tags.map((tag) => (
              <Link key={tag.id} href={`/?tag=${encodeURIComponent(tag.id)}`} title={tag.name} className="inline-flex h-8 max-w-full shrink-0 items-center rounded-control-xs bg-bg-control px-2.5 py-1 text-xs text-text-secondary hover:bg-bg-raised hover:text-text-primary focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-border-focus"><span className="truncate">{tag.name}</span></Link>
            )) : <p className="flex min-h-8 items-center py-1 text-xs text-text-secondary">{t("noTags")}</p>}
          </div>
        </div>
        <button className={`${ITEM_DETAILS_CONTROL} mt-3 w-full`} type="button" disabled={disabled} onClick={onOrganize}>
          <LayersIcon className="size-4" />{t("organize")}
        </button>
      </div>
      <div className="mb-3 mt-4 grid shrink-0 gap-2 border-t border-border-control pt-3">
        {controls}
        <div className={`grid gap-2 ${mediaAction ? "grid-cols-2" : ""}`} role="group" aria-label={mediaAction ? t("imageActions") : t("itemActions")}>
          {mediaAction}
          <button className={ITEM_DETAILS_CONTROL} type="button" aria-label={editLabel ?? t("editDetails")} disabled={disabled || editDisabled} onClick={onEdit}>
            <EditIcon className="size-4" />{t("editDetails")}
          </button>
        </div>
      </div>
      {children}
      <div className="mt-auto grid shrink-0 gap-2 border-t border-border-control pt-3">
        <button className={`${ITEM_DETAILS_CONTROL} whitespace-nowrap text-text-danger hover:bg-bg-danger focus-visible:bg-bg-danger`} type="button" aria-label={deleteLabel ?? t("moveItemToTrash")} disabled={disabled} onClick={onDelete}>
          <DeleteIcon className="size-4" />{t("moveToTrash")}
        </button>
      </div>
    </aside>
  );
}
