"use client";

import { useSyncExternalStore } from "react";
import { Toaster as Sonner, toast } from "sonner";
import { languageDirection } from "@/i18n/locales";
import { useLanguage, useTranslations } from "@/i18n/use-translations";

export { toast };

const subscribeToNothing = () => () => {};

type ToasterProps = {
  /**
   * Show only toasts sent with this toasterId (`toast(message, { toasterId })`), for a second toast list laid into a
   * page, such as the design site's open looks; Sonner draws the list where the Toaster renders. Left out, it shows
   * every toast sent without a toasterId.
   */
  id?: string;
};

/**
 * Mount once at the app root to show toast() notices; library undo and status notices use the top bar instead.
 *
 * @import import { Toaster } from "@/components/ui/primitives/toaster";
 */
export function Toaster({ id }: ToasterProps) {
  // False on the server and during hydration, true after; keeps Sonner out of SSR markup.
  const mounted = useSyncExternalStore(subscribeToNothing, () => true, () => false);
  const t = useTranslations("Toaster");
  // Toasts sit in the bottom corner at the end of the line: bottom left in a right-to-left language.
  const direction = languageDirection(useLanguage());
  if (!mounted) return null;
  return (
    <Sonner
      id={id}
      theme="dark"
      position={direction === "rtl" ? "bottom-left" : "bottom-right"}
      dir={direction}
      offset={24}
      className="kc-toaster"
      containerAriaLabel={t("notifications")}
      toastOptions={{
        className: "kc-toast",
      }}
    />
  );
}
