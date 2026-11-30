"use client";

import { Button } from "@/components/ui/button";
import { Toaster, toast } from "@/components/ui/toaster";
import { useTranslations } from "@/i18n/use-translations";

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
