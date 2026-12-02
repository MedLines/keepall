"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { observeBackupFolderSettings, supportsFolderBackups, type BackupFolderSettings } from "@/persistence/backup-settings";
import { Button, buttonClassName } from "@/components/ui/primitives/button";
import { useTranslations } from "@/i18n/use-translations";

type Issue = { key: string; needsAccess: boolean };

export function BackupStatusNotice() {
  const t = useTranslations("BackupStatusNotice");
  const [issue, setIssue] = useState<Issue | null>(null);
  const [dismissed, setDismissed] = useState<string | null>(null);

  useEffect(() => {
    if (!supportsFolderBackups()) return;
    let mounted = true;
    let version = 0;
    let settings: BackupFolderSettings | undefined;
    async function refresh() {
      const current = ++version;
      let permission: PermissionState = "granted";
      if (settings?.enabled) {
        try { permission = await settings.directory.queryPermission({ mode: "readwrite" }); }
        catch { permission = "denied"; }
      }
      if (!mounted || current !== version) return;
      const needsAccess = permission !== "granted";
      const next = settings?.enabled && (needsAccess || settings.lastError) ? {
        key: JSON.stringify([settings.connectionId, needsAccess, settings.lastError]), needsAccess,
      } : null;
      setIssue(next);
      // Recovery ends the dismissed episode, even if the same problem returns later.
      if (!next) setDismissed(null);
    }
    const stop = observeBackupFolderSettings((next) => { settings = next; void refresh(); }, () => {
      ++version;
      if (mounted) setIssue(null);
    });
    const resume = () => { if (document.visibilityState === "visible") void refresh(); };
    window.addEventListener("focus", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      mounted = false;
      stop();
      window.removeEventListener("focus", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, []);

  if (!issue || issue.key === dismissed) return null;
  return <aside aria-label={t("label")} className="mb-3 flex flex-wrap items-center gap-3 rounded-control-lg border border-border-control bg-bg-raised p-3 text-sm">
    <p role="status" className="min-w-0 flex-1 basis-48 text-text-secondary">
      {issue.needsAccess ? t("paused") : t("failed")}
    </p>
    <Link href="/settings#backup-heading" className={buttonClassName({ size: "sm" })}>
      {issue.needsAccess ? t("reconnect") : t("review")}
    </Link>
    <Button size="sm" onClick={() => setDismissed(issue.key)}>{t("dismiss")}</Button>
  </aside>;
}
