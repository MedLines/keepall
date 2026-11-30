"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { TextField } from "@/components/ui/text-field";
import { useTranslations } from "@/i18n/use-translations";
import { EDITOR_PARAGRAPHS } from "./editor-paragraphs";

/** How long the demo pretends a save runs. */
const PENDING_MS = 1000;

/**
 * A button that opens the real ModalDialog: the compact rename form or the editor. Saving pretends to run
 * for a moment, then closes. Every value is invented.
 */
export function ModalDialogDemo({ size }: { size: "compact" | "editor" }) {
  const t = useTranslations("SiteDesign");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function save() {
    setBusy(true);
    timer.current = window.setTimeout(() => { setBusy(false); setOpen(false); }, PENDING_MS);
  }

  const compact = size === "compact";
  return <>
    <Button onClick={() => setOpen(true)}>{compact ? t("modalDialog.renameTitle") : t("modalDialog.editTitle")}</Button>
    <ModalDialog
      open={open}
      busy={busy}
      size={size}
      title={compact ? t("modalDialog.renameTitle") : t("modalDialog.editTitle")}
      description={compact ? t("modalDialog.renameDescription") : t("modalDialog.editDescription")}
      onOpenChange={setOpen}
      onSubmit={save}
      footer={<>
        <Button size="lg" disabled={busy} onClick={() => setOpen(false)}>{t("componentGuide.cancel")}</Button>
        <Button type="submit" variant="primary" size="lg" disabled={busy}>{busy ? t("modalDialog.saving") : t("modalDialog.save")}</Button>
      </>}
    >
      {compact
        ? <TextField label={t("modalDialog.nameLabel")} defaultValue={t("modalDialog.nameValue")} disabled={busy} size="lg" />
        : <>
          <TextField label={t("modalDialog.titleLabel")} defaultValue={t("modalDialog.titleValue")} disabled={busy} size="lg" />
          {/* The paragraphs twice, so the body scrolls between the fixed header and footer. */}
          {[...EDITOR_PARAGRAPHS, ...EDITOR_PARAGRAPHS].map((key, index) => (
            <p key={index} className="text-sm leading-relaxed text-text-primary">{t(`modalDialog.${key}`)}</p>
          ))}
        </>}
    </ModalDialog>
  </>;
}
