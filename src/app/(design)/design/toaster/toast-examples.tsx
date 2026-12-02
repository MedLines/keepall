"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/primitives/button";
import { Toaster, toast } from "@/components/ui/primitives/toaster";
import { useTranslations } from "@/i18n/use-translations";
import { InlineLayer } from "../inline-layer";
import { useDesignTranslations } from "@/i18n/design";

/**
 * A button that fires the contact form's success toast ((app)/contact/contact-form.tsx), with the page's own
 * Toaster mounted beside it (the design site has no app layout).
 */
export function SentToastButton() {
  const t = useTranslations("ContactForm");
  const site = useDesignTranslations();
  return <>
    <Button onClick={() => toast.success(t("sent"))}>{site("toaster.send")}</Button>
    <Toaster />
  </>;
}

/** Buttons for the toasts no screen sends yet: a plain notice and an error. */
export function UnusedToastButtons() {
  const t = useDesignTranslations();
  return <>
    <Button onClick={() => toast(t("toaster.plainMessage"))}>{t("toaster.plain")}</Button>
    <Button onClick={() => toast.error(t("toaster.errorMessage"))}>{t("toaster.error")}</Button>
  </>;
}

const HELD = "design-held-open";

/**
 * The contact form's success toast held open in place: a second Toaster with its own id, drawn inside an
 * InlineLayer. The toast never times out, and its fixed id keeps a remount from stacking copies.
 */
export function ToastsHeldOpen() {
  const t = useTranslations("ContactForm");
  useEffect(() => {
    toast.success(t("sent"), { id: `${HELD}-sent`, toasterId: HELD, duration: Infinity });
  }, [t]);
  return (
    <InlineLayer className="h-40 rounded-panel border border-border-control bg-bg-canvas">
      {() => <Toaster id={HELD} />}
    </InlineLayer>
  );
}
