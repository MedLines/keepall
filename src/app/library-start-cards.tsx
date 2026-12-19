"use client";

import { useId, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { ExternalLinkIcon, InternetIcon, LayersIcon, LibraryIcon, PlusIcon } from "@/components/ui/primitives/icons";
import { useTranslations } from "@/i18n/use-translations";
import { CHROME_EXTENSION_URL } from "./(app)/help/guides";
import { openBulkImportDialog, openCaptureDialog } from "./capture-events";
import { useSitePath } from "./use-site-path";
import "./library-empty-state.css";

type CardBody = { icon: ReactNode; title: string; description: string; primary?: boolean };
type ActionCard = CardBody & { onClick: () => void; busy?: boolean };
type LinkCard = CardBody & { href: string; external?: boolean };

function cardClassName(primary: boolean | undefined) {
  return `library-start-card ui-control rounded-panel ${primary ? "ui-primary" : ""}`;
}

function StartCardContent({ icon, title, description, titleId, descriptionId, after }: CardBody & { titleId: string; descriptionId: string; after?: ReactNode }) {
  return <>
    <span className="library-start-icon" aria-hidden="true">{icon}</span>
    <span className="library-start-text">
      <span id={titleId} className="library-start-title">{title}{after}</span>
      <span id={descriptionId} className="library-start-description">{description}</span>
    </span>
  </>;
}

/**
 * While `busy`, the card keeps its title, size and hover fill and only swaps its icon for a spinner: the box never
 * moves under the pointer. It is not `disabled` (that drops the hover fill mid-press); clicks are ignored instead.
 */
function StartActionCard({ onClick, busy = false, icon, ...body }: ActionCard) {
  const titleId = useId();
  const descriptionId = useId();
  const shownIcon = busy ? <span className="library-start-spinner motion-safe:animate-spin" /> : icon;
  return (
    // oxlint-disable-next-line design-system/no-rebuilt-primitives -- a start card is a large two-line target with an icon, a title and a description; Button's closed sizes are one-line pills
    <button type="button" className={cardClassName(body.primary)} aria-labelledby={titleId} aria-describedby={descriptionId}
      aria-busy={busy || undefined} onClick={busy ? undefined : onClick}>
      <StartCardContent {...body} icon={shownIcon} titleId={titleId} descriptionId={descriptionId} />
    </button>
  );
}

function StartLinkCard({ href, external = false, ...body }: LinkCard) {
  const t = useTranslations("LibraryEmptyState");
  const titleId = useId();
  const descriptionId = useId();
  const after = external ? <>
    <span className="library-start-external" aria-hidden="true"><ExternalLinkIcon /></span>
    <span className="sr-only"> {t("opensInNewTab")}</span>
  </> : null;
  return (
    <Link className={cardClassName(body.primary)} href={href} aria-labelledby={titleId} aria-describedby={descriptionId}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      <StartCardContent {...body} titleId={titleId} descriptionId={descriptionId} after={after} />
    </Link>
  );
}

const subscribeNever = () => () => {};
/** Chrome exposes `runtime` to this page only when an extension that lists Keepall's address, Keepall Capture, is installed. */
const readExtensionInstalled = () => Boolean((globalThis as { chrome?: { runtime?: { sendMessage?: unknown } } }).chrome?.runtime?.sendMessage);
const serverExtensionInstalled = () => false;

type Props = {
  /** Adds the sample items; the card waits while `samplesBusy`. */
  onTrySamples?: () => void;
  samplesBusy?: boolean;
  /** Picks and imports a bookmarks file; without it the card opens the full import dialog. */
  onImportBookmarks?: () => void;
  bookmarksBusy?: boolean;
};

/**
 * Four equal ways to start an empty library: save an item (the one primary action), try sample items, import
 * browser bookmarks, and get the Chrome extension, or learn to use it once it is installed.
 *
 * @import import { LibraryStartCards } from "@/app/library-start-cards";
 */
export function LibraryStartCards({ onTrySamples, samplesBusy = false, onImportBookmarks, bookmarksBusy = false }: Props) {
  const t = useTranslations("LibraryEmptyState");
  const sitePath = useSitePath();
  const extensionInstalled = useSyncExternalStore(subscribeNever, readExtensionInstalled, serverExtensionInstalled);
  const busyLabel = samplesBusy ? t("startSamplesBusy") : bookmarksBusy ? t("startImportBusy") : "";
  return <>
    <div className="library-start-grid">
      <StartActionCard primary icon={<PlusIcon />} title={t("startSaveTitle")} description={t("startSaveDescription")} onClick={openCaptureDialog} />
      {onTrySamples ? <StartActionCard icon={<LayersIcon />} title={t("startSamplesTitle")}
        description={t("startSamplesDescription")} busy={samplesBusy} onClick={onTrySamples} /> : null}
      <StartActionCard icon={<LibraryIcon />} title={t("startImportTitle")} description={t("startImportDescription")}
        busy={bookmarksBusy} onClick={onImportBookmarks ?? openBulkImportDialog} />
      {extensionInstalled
        ? <StartLinkCard icon={<InternetIcon />} title={t("startExtensionInstalledTitle")} description={t("startExtensionInstalledDescription")} href={sitePath("/help/chrome-capture")} />
        : <StartLinkCard icon={<InternetIcon />} title={t("startExtensionTitle")} description={t("startExtensionDescription")} href={CHROME_EXTENSION_URL} external />}
    </div>
    <span className="sr-only" role="status" aria-live="polite">{busyLabel}</span>
  </>;
}
