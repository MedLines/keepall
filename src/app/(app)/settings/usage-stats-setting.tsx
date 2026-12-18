"use client";

import { useSyncExternalStore } from "react";
import { SegmentedControl } from "@/components/ui/primitives/segmented-control";
import { useTranslations } from "@/i18n/use-translations";
import {
  analyticsSharingOn,
  doNotTrackOn,
  productAnalyticsConfigured,
  setAnalyticsSharing,
  subscribeToAnalyticsSharing,
} from "../../product-analytics";
import { SettingsLink } from "./settings-link";
import { headingClass, paragraphClass, sectionClass } from "./settings-styles";

type Sharing = "on" | "off";

/**
 * Settings section with the On and Off switch for anonymous usage stats, and a link to what the privacy policy
 * says about them. With Do Not Track on, the switch shows Off and cannot be changed.
 *
 * @import import { UsageStatsSection } from "@/app/(app)/settings/usage-stats-setting";
 */
export function UsageStatsSection({ on, doNotTrack, onChange }: {
  on: boolean;
  doNotTrack: boolean;
  onChange: (on: boolean) => void;
}) {
  const t = useTranslations("UsageStatsSetting");
  return <section className={sectionClass} aria-labelledby="usage-stats-heading">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 flex-1">
        <h2 id="usage-stats-heading" className={headingClass}>{t("label")}</h2>
        <p className={paragraphClass}>{t("description")}</p>
        {doNotTrack && <p className="mt-1 text-xs text-text-secondary">{t("doNotTrack")}</p>}
      </div>
      <SegmentedControl<Sharing>
        label={t("label")}
        className="w-36"
        value={on && !doNotTrack ? "on" : "off"}
        disabled={doNotTrack}
        choices={[{ value: "on", label: t("on") }, { value: "off", label: t("off") }]}
        onChange={(value) => onChange(value === "on")}
      />
    </div>
    <div className="mt-4 flex flex-wrap gap-2">
      <SettingsLink href="/privacy#hosting">{t("privacyLink")}</SettingsLink>
    </div>
  </section>;
}

function subscribeToNothing() {
  return () => {};
}

/**
 * The usage stats section wired to this browser's switch, shared with `?analytics=off|on`. Renders nothing in a
 * build without a PostHog key.
 *
 * @import import { UsageStatsSetting } from "@/app/(app)/settings/usage-stats-setting";
 */
export function UsageStatsSetting() {
  const on = useSyncExternalStore(subscribeToAnalyticsSharing, analyticsSharingOn, () => true);
  const doNotTrack = useSyncExternalStore(subscribeToNothing, doNotTrackOn, () => false);
  if (!productAnalyticsConfigured()) return null;
  return <UsageStatsSection on={on} doNotTrack={doNotTrack} onChange={setAnalyticsSharing} />;
}
