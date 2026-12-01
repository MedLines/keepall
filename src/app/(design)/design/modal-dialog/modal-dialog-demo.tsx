"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { TextField } from "@/components/ui/text-field";
import { useTranslations } from "@/i18n/use-translations";
import { InlineLayer } from "../inline-layer";

/** compact and editor are the two sizes; saving opens mid-save; footerOnly has no body. */
export type ModalDialogDemoKind = "compact" | "editor" | "saving" | "footerOnly";

/** How long the demo pretends a save runs. */
const PENDING_MS = 1000;
/** How long a dialog that opens mid-save stays busy, so the state can be read. */
const OPEN_BUSY_MS = 3000;
const PARAGRAPHS = ["paragraphOne", "paragraphTwo", "paragraphThree", "paragraphFour"] as const;

/** The body for each kind. footerOnly passes no children at all, so ModalDialog draws no body area. */
function ModalDialogBody({ kind, busy }: { kind: Exclude<ModalDialogDemoKind, "footerOnly">; busy: boolean }) {
  const t = useTranslations("SiteDesign");
  if (kind === "editor") return <>
    <TextField label={t("modalDialog.titleLabel")} defaultValue={t("modalDialog.titleValue")} disabled={busy} size="lg" />
    {/* The paragraphs twice, so the body scrolls between the fixed header and footer. */}
    {[...PARAGRAPHS, ...PARAGRAPHS].map((key, index) => (
      <p key={index} className="text-sm leading-relaxed text-text-primary">{t(`modalDialog.${key}`)}</p>
    ))}
  </>;
  return <TextField label={t("modalDialog.nameLabel")} defaultValue={t("modalDialog.nameValue")} disabled={busy} size="lg" />;
}

/**
 * A button that opens the real ModalDialog in one of its sizes or states. Saving pretends to run for a moment,
 * then closes. Every value is invented.
 */
export function ModalDialogDemo({ kind }: { kind: ModalDialogDemoKind }) {
  const t = useTranslations("SiteDesign");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function later(ms: number, then: () => void) {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(then, ms);
  }

  function openDialog() {
    setOpen(true);
    setBusy(kind === "saving");
    if (kind === "saving") later(OPEN_BUSY_MS, () => setBusy(false));
  }

  function save() {
    setBusy(true);
    later(PENDING_MS, () => { setBusy(false); setOpen(false); });
  }

  const text = {
    compact: { title: t("modalDialog.renameTitle"), description: t("modalDialog.renameDescription"), action: t("modalDialog.save") },
    saving: { title: t("modalDialog.renameTitle"), description: t("modalDialog.renameDescription"), action: t("modalDialog.save") },
    editor: { title: t("modalDialog.editTitle"), description: t("modalDialog.editDescription"), action: t("modalDialog.save") },
    footerOnly: { title: t("modalDialog.exportTitle"), description: t("modalDialog.exportDescription"), action: t("modalDialog.export") },
  }[kind];

  return <>
    <Button onClick={openDialog}>{text.title}</Button>
    <ModalDialog
      open={open}
      busy={busy}
      size={kind === "editor" ? "editor" : "compact"}
      title={text.title}
      description={text.description}
      onOpenChange={setOpen}
      onSubmit={save}
      footer={<>
        <Button size="lg" disabled={busy} onClick={() => setOpen(false)}>{t("componentGuide.cancel")}</Button>
        <Button type="submit" variant="primary" size="lg" disabled={busy}>{busy ? t("modalDialog.saving") : text.action}</Button>
      </>}
    >
      {kind === "footerOnly" ? null : <ModalDialogBody kind={kind} busy={busy} />}
    </ModalDialog>
  </>;
}

const noop = () => {};

/**
 * The real ModalDialog held open in place (InlineLayer) at a size or in a state: drawn into the box through its
 * `container`, which also makes it not modal. Every value is invented.
 */
export function ModalDialogOpenLook({ kind }: { kind: ModalDialogDemoKind }) {
  const t = useTranslations("SiteDesign");
  const busy = kind === "saving";
  const editor = kind === "editor";
  const title = editor ? t("modalDialog.editTitle") : kind === "footerOnly" ? t("modalDialog.exportTitle") : t("modalDialog.renameTitle");
  const description = editor ? t("modalDialog.editDescription") : kind === "footerOnly" ? t("modalDialog.exportDescription") : t("modalDialog.renameDescription");
  const action = kind === "footerOnly" ? t("modalDialog.export") : t("modalDialog.save");
  return (
    <InlineLayer className={`${editor ? "h-184" : "h-96"} rounded-panel bg-bg-canvas`}>
      {(container) => (
        <ModalDialog
          open
          container={container}
          busy={busy}
          size={editor ? "editor" : "compact"}
          title={title}
          description={description}
          onOpenChange={noop}
          onSubmit={noop}
          footer={<>
            <Button size="lg" disabled={busy}>{t("componentGuide.cancel")}</Button>
            <Button type="submit" variant="primary" size="lg" disabled={busy}>{busy ? t("modalDialog.saving") : action}</Button>
          </>}
        >
          {kind === "footerOnly" ? null : <ModalDialogBody kind={kind} busy={busy} />}
        </ModalDialog>
      )}
    </InlineLayer>
  );
}
