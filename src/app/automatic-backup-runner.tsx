"use client";

import { useEffect } from "react";
import { supportsFolderBackups } from "@/persistence/backup-settings";
import { startBackupScheduler } from "@/persistence/backup-scheduler";
import { trackEvent } from "./product-analytics";

export function AutomaticBackupRunner() {
  useEffect(() => {
    // Extension bridge frames save library data but must not start a backup job.
    if (window.self === window.top && supportsFolderBackups()) {
      return startBackupScheduler((result) => { if (result === "failed") trackEvent("backup_failed", { kind: "automatic" }); });
    }
  }, []);
  return null;
}
