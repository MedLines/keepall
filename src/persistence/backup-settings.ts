import { readBackupSnapshot } from "./backup-snapshot";
import { liveQuery } from "dexie";
import { isBackupExportError, type BackupExportCode } from "@/domain/backup-validation";
import type { MissingOriginals } from "@/domain/missing-originals";
import { getDb } from "./db";
import { exportKeepallArchive } from "./backup-archive";
import { BackupFolderError, pruneAutomaticBackups, removeAutomaticBackup, writeAutomaticBackup, type BackupFolderFailureReason, type CompletedAutomaticBackup } from "./backup-folder";

export type BackupFolderHandle = FileSystemDirectoryHandle & {
  queryPermission(options: { mode: "readwrite" }): Promise<PermissionState>;
  requestPermission(options: { mode: "readwrite" }): Promise<PermissionState>;
};

export type BackupFolderSettings = {
  id: "folder";
  libraryId: string;
  connectionId: string;
  enabled: boolean;
  directory: BackupFolderHandle;
  /** In the order they were written; cleanup keeps the last three. */
  completed: CompletedAutomaticBackup[];
  /** English, for logs. The UI shows the message for `lastErrorReason`. */
  lastError: string | null;
  /** Missing on failures recorded before reasons were stored. */
  lastErrorReason?: BackupFailureReason | null;
  /** The items the message names when the reason is "export-original-missing". Missing on older rows. */
  lastErrorValues?: MissingOriginals | null;
  /** English, for logs. Set when older backups couldn't be removed. */
  cleanupWarning: string | null;
  lastBackupRevision?: string;
  lastBackedUpItemCount?: number;
  lastAttemptAt?: number;
};

type PickerWindow = Window & {
  showDirectoryPicker?: (options: { id: string; mode: "readwrite" }) => Promise<BackupFolderHandle>;
};

export function supportsFolderBackups(): boolean {
  return typeof window !== "undefined" && window.isSecureContext &&
    typeof (window as PickerWindow).showDirectoryPicker === "function" &&
    typeof navigator.locks?.request === "function";
}

/** Invoke directly from the click handler, before awaiting database or export work. */
export async function chooseBackupFolder(): Promise<BackupFolderHandle | null> {
  const pickerWindow = window as PickerWindow;
  if (!supportsFolderBackups() || !pickerWindow.showDirectoryPicker) {
    throw new BackupFolderError("unsupported");
  }
  try {
    return await pickerWindow.showDirectoryPicker({ id: "keepall-backups", mode: "readwrite" });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return null;
    throw error;
  }
}

export function getBackupFolderSettings() {
  return getDb().backupSettings.get("folder");
}

export function observeBackupFolderSettings(
  onChange: (settings: BackupFolderSettings | undefined) => void,
  onError: (error: unknown) => void,
): () => void {
  const subscription = liveQuery(getBackupFolderSettings).subscribe({ next: onChange, error: onError });
  return () => subscription.unsubscribe();
}

export function observeBackupFolderStatus(
  onChange: (status: { settings?: BackupFolderSettings; hasPendingChanges: boolean }) => void,
  onError: (error: unknown) => void,
): () => void {
  const subscription = liveQuery(() => {
    const db = getDb();
    return db.transaction("r", db.backupSettings, db.backupState, async () => {
      const [settings, state] = await Promise.all([getBackupFolderSettings(), db.backupState.get("library")]);
      return { settings, hasPendingChanges: settings?.lastBackupRevision !== (state?.revision ?? "initial") };
    });
  }).subscribe({ next: onChange, error: onError });
  return () => subscription.unsubscribe();
}

/** Why a folder backup failed: the folder, the library itself, or "unknown" for anything else. */
export type BackupFailureReason = BackupFolderFailureReason | BackupExportCode | "unknown";

export function backupFailureReason(error: unknown): BackupFailureReason {
  if (isBackupExportError(error)) return error.code;
  return error instanceof BackupFolderError ? error.reason : "unknown";
}

/** The items a failure names, stored beside its reason. */
export function backupFailureValues(error: unknown): MissingOriginals | null {
  return isBackupExportError(error) && error.code === "export-original-missing" ? error.values as MissingOriginals : null;
}

/** English, for logs and agents. People read the message for backupFailureReason. */
export function backupFailureMessage(error: unknown): string {
  return error instanceof BackupFolderError || isBackupExportError(error) ? error.message :
    "Couldn't save the backup. Check folder access and disk space, then try again.";
}

async function updateConnection(settings: BackupFolderSettings, changes: Partial<BackupFolderSettings>) {
  const db = getDb();
  return db.transaction("rw", db.backupSettings, async () => {
    const current = await db.backupSettings.get("folder");
    // A disabled or replaced connection must not be revived by a late job.
    if (!current || current.connectionId !== settings.connectionId || !current.enabled) return null;
    const next = { ...current, ...changes };
    await db.backupSettings.put(next);
    return next;
  });
}

async function withBackupLock<T>(job: () => Promise<T>): Promise<T> {
  return navigator.locks.request("keepall:folder-backup", { ifAvailable: true }, async (lock) => {
    if (!lock) throw new BackupFolderError("busy");
    return job();
  });
}

function ensureLibraryNotEmpty(settings: BackupFolderSettings, count: number) {
  const previouslyPopulated = (settings.lastBackedUpItemCount ?? 0) > 0 ||
    (settings.lastBackedUpItemCount === undefined && settings.completed.length > 0);
  if (count === 0 && previouslyPopulated) {
    throw new BackupFolderError("library-empty");
  }
}

async function connectionIsCurrent(settings: BackupFolderSettings) {
  const current = await getBackupFolderSettings();
  return current?.enabled && current.connectionId === settings.connectionId;
}

/** For a run stopped or turned off just after its write. No record of the copy exists, so cleanup would never find it. */
async function discardUnrecordedBackup(settings: BackupFolderSettings, completed: CompletedAutomaticBackup, signal?: AbortSignal) {
  await removeAutomaticBackup(settings.directory, completed.fileName);
  signal?.throwIfAborted();
  return false;
}

async function saveConnectedBackup(settings: BackupFolderSettings, signal?: AbortSignal, now = Date.now()) {
  try {
    signal?.throwIfAborted();
    await updateConnection(settings, { lastAttemptAt: now });
    if (await settings.directory.queryPermission({ mode: "readwrite" }) !== "granted") {
      throw new BackupFolderError("permission-required");
    }
    await ensureLibraryNotEmpty(settings, await getDb().items.count());
    const snapshot = await readBackupSnapshot();
    await ensureLibraryNotEmpty(settings, snapshot.items.length);
    signal?.throwIfAborted();
    if (!await connectionIsCurrent(settings)) return false;
    const identity = { libraryId: settings.libraryId, snapshotId: crypto.randomUUID() };
    const archive = await exportKeepallArchive(now, identity, snapshot);
    signal?.throwIfAborted();
    if (!await connectionIsCurrent(settings)) return false;
    const completed = await writeAutomaticBackup(settings.directory, archive, identity, signal);
    // Persist the new success before pruning, so a crash cannot lose its receipt.
    const saved = signal?.aborted ? null : await updateConnection(settings, {
      completed: [...settings.completed, completed], lastError: null, lastErrorReason: null, lastErrorValues: null, cleanupWarning: null,
      lastBackupRevision: snapshot.revision, lastBackedUpItemCount: snapshot.items.length,
    });
    if (!saved) return await discardUnrecordedBackup(settings, completed, signal);
    if (signal?.aborted) return false;
    await ensureLibraryNotEmpty(saved, await getDb().items.count());
    if (!await connectionIsCurrent(settings) || signal?.aborted) return true;
    const cleaned = await pruneAutomaticBackups(settings.directory, settings.libraryId, saved.completed, async () => {
      if (signal?.aborted || !await connectionIsCurrent(settings)) return false;
      ensureLibraryNotEmpty(saved, await getDb().items.count());
      return true;
    });
    await updateConnection(settings, {
      completed: cleaned.backups,
      cleanupWarning: cleaned.cleanupError ? "Backup saved, but older backups couldn't be removed. Try Back up now again later." : null,
    });
    return true;
  } catch (error) {
    if (!signal?.aborted) await updateConnection(settings, {
      lastError: backupFailureMessage(error), lastErrorReason: backupFailureReason(error), lastErrorValues: backupFailureValues(error),
    });
    throw error;
  }
}

export function connectBackupFolder(directory: BackupFolderHandle, signal?: AbortSignal) {
  return withBackupLock(async () => {
    signal?.throwIfAborted();
    if (await directory.queryPermission({ mode: "readwrite" }) !== "granted") {
      throw new BackupFolderError("permission-required");
    }
    const previous = await getBackupFolderSettings();
    const sameFolder = previous ? await directory.isSameEntry(previous.directory).catch(() => false) : false;
    const settings: BackupFolderSettings = {
      id: "folder", libraryId: previous?.libraryId ?? crypto.randomUUID(), connectionId: crypto.randomUUID(),
      enabled: true, directory, completed: sameFolder ? previous!.completed : [],
      lastError: null, lastErrorReason: null, lastErrorValues: null, cleanupWarning: null,
      lastBackedUpItemCount: previous?.lastBackedUpItemCount ?? (previous?.completed.length ? 1 : undefined),
    };
    signal?.throwIfAborted();
    await getDb().backupSettings.put(settings);
    await saveConnectedBackup(settings, signal);
  });
}

export function saveFolderBackup(signal?: AbortSignal) {
  return withBackupLock(async () => {
    const settings = await getBackupFolderSettings();
    if (!settings?.enabled) throw new BackupFolderError("no-folder");
    await saveConnectedBackup(settings, signal);
  });
}

export async function disableBackupFolder() {
  const db = getDb();
  await db.transaction("rw", db.backupSettings, async () => {
    const settings = await db.backupSettings.get("folder");
    if (settings) await db.backupSettings.put({
      ...settings, enabled: false, connectionId: crypto.randomUUID(), lastError: null, lastErrorReason: null, lastErrorValues: null, cleanupWarning: null,
    });
  });
}

export const AUTOMATIC_BACKUP_INTERVAL_MS = 30 * 60 * 1000;
type ScheduledResult = "saved" | "unchanged" | "not-due" | "off" | "busy" | "failed";

/** Recheck under the shared lock so two tabs cannot back up the same revision. */
export async function runScheduledFolderBackup(now = Date.now(), signal?: AbortSignal): Promise<ScheduledResult> {
  return navigator.locks.request("keepall:folder-backup", { ifAvailable: true }, async (lock) => {
    if (!lock) return "busy";
    const db = getDb();
    const [settings, state] = await db.transaction("r", db.backupSettings, db.backupState, () =>
      Promise.all([getBackupFolderSettings(), db.backupState.get("library")]),
    );
    if (!settings?.enabled || signal?.aborted) return "off";
    if (settings.lastBackupRevision === (state?.revision ?? "initial")) return "unchanged";
    // Times after now come from a clock that was ahead. Waiting for them would stop scheduled backups.
    const lastAttempt = Math.max(0, ...[settings.lastAttemptAt, settings.completed.at(-1)?.completedAt]
      .filter((time): time is number => time !== undefined && time <= now));
    if (now - lastAttempt < AUTOMATIC_BACKUP_INTERVAL_MS) return "not-due";
    try {
      return await saveConnectedBackup(settings, signal, now) ? "saved" : "off";
    } catch {
      // The save records actionable errors. Wait for the next interval or a user retry.
      return signal?.aborted ? "off" : "failed";
    }
  });
}
