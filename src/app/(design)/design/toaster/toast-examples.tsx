"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Toaster, toast } from "@/components/ui/toaster";
import { useTranslations } from "@/i18n/use-translations";
import { InlineLayer } from "../inline-layer";

/** Buttons that fire real toasts, with the page's own Toaster mounted beside them (the design site has no app layout). */
export function ToastButtons() {
  const t = useTranslations("SiteDesign");
  return <>
    <Button onClick={() => toast(t("toaster.plainMessage"))}>{t("toaster.plain")}</Button>
    <Button onClick={() => toast.success(t("toaster.successMessage"))}>{t("toaster.success")}</Button>
    <Button onClick={() => toast.error(t("toaster.errorMessage"))}>{t("toaster.error")}</Button>
    <Toaster />
  </>;
}

const HELD = "design-held-open";

/**
 * Real toasts held open in place: a second Toaster with its own id, drawn inside an InlineLayer, showing a notice
 * and a success that never time out. Fixed toast ids keep a remount from stacking copies.
 */
export function ToastsHeldOpen() {
  const t = useTranslations("SiteDesign");
  useEffect(() => {
    toast(t("toaster.plainMessage"), { id: `${HELD}-notice`, toasterId: HELD, duration: Infinity });
    toast.success(t("toaster.successMessage"), { id: `${HELD}-success`, toasterId: HELD, duration: Infinity });
  }, [t]);
  return (
    <InlineLayer className="h-48 rounded-panel border border-border-control bg-bg-canvas">
      {() => <Toaster id={HELD} />}
    </InlineLayer>
  );
}
