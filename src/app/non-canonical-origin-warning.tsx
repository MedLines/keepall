"use client";

import { useTranslations } from "@/i18n/use-translations";

type NonCanonicalOriginWarningProps = {
  canonicalOrigin: string;
};

export function NonCanonicalOriginWarning({
  canonicalOrigin,
}: NonCanonicalOriginWarningProps) {
  const t = useTranslations("NonCanonicalOriginWarning");
  return (
    <div
      className="border-b border-border-warning bg-bg-warning px-4 py-2 text-center text-sm text-text-warning"
      role="alert"
      data-testid="non-canonical-origin-warning"
    >
      {t.rich("message", {
        origin: canonicalOrigin,
        link: (chunks) => (
          <a
            className="font-medium underline underline-offset-2"
            href={canonicalOrigin}
          >
            {chunks}
          </a>
        ),
      })}
    </div>
  );
}
