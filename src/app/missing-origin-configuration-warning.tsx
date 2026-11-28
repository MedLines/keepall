"use client";

import { useTranslations } from "@/i18n/use-translations";

export function MissingOriginConfigurationWarning() {
  const t = useTranslations("MissingOriginConfigurationWarning");
  return (
    <div
      className="border-b border-border-danger bg-bg-danger px-4 py-2 text-center text-sm text-text-danger"
      role="alert"
      data-testid="missing-origin-configuration-warning"
    >
      {t.rich("message", {
        variable: "NEXT_PUBLIC_KEEPALL_ORIGIN",
        code: (chunks) => <code className="font-mono text-xs">{chunks}</code>,
      })}
    </div>
  );
}
