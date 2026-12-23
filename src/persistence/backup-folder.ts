import { automaticBackupFileName, type AutomaticBackupIdentity } from "@/domain/automatic-backup";
import { readAutomaticBackupMetadata, validateKeepallArchive } from "./backup-archive";

type BackupFile = {
  getFile(): Promise<Blob>;
  createWritable(): Promise<Pick<FileSystemWritableFileStream, "write" | "close" | "abort">>;
};

export type BackupDirectory = {
  queryPermission(options: { mode: "readwrite" }): Promise<PermissionState>;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<BackupFile>;
  removeEntry(name: string): Promise<void>;
};

export type CompletedAutomaticBackup = AutomaticBackupIdentity & {
  fileName: string;
  exportedAt: number;
  completedAt: number;
  byteLength: number;
};

type BackupFolderErrorCode = "permission-required" | "file-exists" | "write-failed" | "verification-failed";

/** Each reason has one message; `code` groups reasons for callers that only need the kind of failure. */
const FAILURES = {
  "permission-required": { code: "permission-required", message: "Reconnect the backup folder to allow writing." },
  "file-exists": { code: "file-exists", message: "A backup with this name already exists. Try again with a new snapshot." },
  "archive-unverified": { code: "verification-failed", message: "The backup archive could not be verified. Existing backups were kept." },
  "write-failed": { code: "write-failed", message: "Could not save the backup. Check folder access and available disk space." },
  "saved-unverified": { code: "verification-failed", message: "The saved backup could not be verified. Existing backups were kept." },
  "receipt-failed": { code: "write-failed", message: "The backup completion record could not be saved. Existing backups were kept." },
  "unsupported": { code: "write-failed", message: "Folder backups are not supported in this browser. Use Export backup instead." },
  "busy": { code: "write-failed", message: "Another Keepall tab is saving a backup. Try again shortly." },
  "library-empty": { code: "write-failed", message: "Folder backups are paused because your library is empty. Import a saved backup or add an item to resume. Existing backups are kept." },
  "no-folder": { code: "write-failed", message: "Choose or enable a backup folder first." },
} as const satisfies Record<string, { code: BackupFolderErrorCode; message: string }>;

export type BackupFolderFailureReason = keyof typeof FAILURES;

/** A folder backup failure. The UI maps `reason` to a message; the English `message` stays for logs and agents. */
export class BackupFolderError extends Error {
  readonly code: BackupFolderErrorCode;

  constructor(public readonly reason: BackupFolderFailureReason, cause?: unknown) {
    super(FAILURES[reason].message, { cause });
    this.code = FAILURES[reason].code;
    this.name = "BackupFolderError";
  }
}

function folderError(reason: BackupFolderFailureReason, cause: unknown) {
  if (cause instanceof DOMException && cause.name === "NotAllowedError") {
    return new BackupFolderError("permission-required", cause);
  }
  return new BackupFolderError(reason, cause);
}

async function requirePermission(directory: BackupDirectory) {
  if (await directory.queryPermission({ mode: "readwrite" }) !== "granted") {
    throw new BackupFolderError("permission-required");
  }
}

/** False only when the folder has no file with this name. A permission or read error is thrown. */
async function fileExists(directory: BackupDirectory, name: string): Promise<boolean> {
  try {
    await directory.getFileHandle(name);
    return true;
  } catch (error) {
    if (error instanceof DOMException && error.name === "NotFoundError") return false;
    throw error;
  }
}

async function requireNewFile(directory: BackupDirectory, name: string) {
  if (await fileExists(directory, name)) throw new BackupFolderError("file-exists");
}

async function writeFile(directory: BackupDirectory, name: string, data: Blob | string, signal?: AbortSignal) {
  signal?.throwIfAborted();
  const handle = await directory.getFileHandle(name, { create: true });
  const stream = await handle.createWritable();
  try {
    signal?.throwIfAborted();
    await stream.write(data);
    signal?.throwIfAborted();
    await stream.close();
  } catch (error) {
    // Aborting can itself fail after the browser has closed or lost the stream.
    await stream.abort().catch(() => {});
    throw error;
  }
  return handle;
}

async function verifyBytes(expected: Blob, saved: Blob, signal?: AbortSignal) {
  if (saved.size !== expected.size) throw new Error("Backup size changed while saving");
  // Compare bounded chunks rather than allocate another full copy of a large library.
  const chunkSize = 1024 * 1024;
  for (let offset = 0; offset < expected.size; offset += chunkSize) {
    signal?.throwIfAborted();
    const [left, right] = await Promise.all([
      expected.slice(offset, offset + chunkSize).arrayBuffer(),
      saved.slice(offset, offset + chunkSize).arrayBuffer(),
    ]);
    const bytes = new Uint8Array(left);
    const savedBytes = new Uint8Array(right);
    if (bytes.length !== savedBytes.length || bytes.some((byte, index) => byte !== savedBytes[index])) {
      throw new Error("Backup bytes changed while saving");
    }
  }
}

function matchesRecord(value: unknown, expected: CompletedAutomaticBackup): boolean {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return record.format === "keepall-automatic-backup" && record.version === 1 &&
    record.libraryId === expected.libraryId && record.snapshotId === expected.snapshotId &&
    record.fileName === expected.fileName && record.exportedAt === expected.exportedAt &&
    record.completedAt === expected.completedAt && record.byteLength === expected.byteLength;
}

export async function writeAutomaticBackup(
  directory: BackupDirectory,
  archive: Blob,
  identity: AutomaticBackupIdentity,
  signal?: AbortSignal,
): Promise<CompletedAutomaticBackup> {
  signal?.throwIfAborted();
  await requirePermission(directory);
  let exportedAt: number;
  try {
    const metadata = await readAutomaticBackupMetadata(archive);
    if (metadata.automaticBackup?.libraryId !== identity.libraryId || metadata.automaticBackup.snapshotId !== identity.snapshotId) {
      throw new Error("Backup identity does not match the selected library");
    }
    exportedAt = metadata.exportedAt;
  } catch (error) {
    throw new BackupFolderError("archive-unverified", error);
  }
  const fileName = automaticBackupFileName(identity, exportedAt);
  // Both names are free, so every file with them from here on is this run's.
  await requireNewFile(directory, fileName);
  await requireNewFile(directory, `${fileName}.complete.json`);
  try {
    return await writeVerifiedFiles(directory, archive, { ...identity, fileName, exportedAt }, signal);
  } catch (error) {
    // Nothing tracks an unfinished backup, so it would stay and fill the disk.
    await removeAutomaticBackup(directory, fileName);
    if (signal?.aborted) throw signal.reason;
    throw error;
  }
}

/**
 * Removes a backup that the current run created and nothing records. Never call it for a completed backup.
 * Failing to remove a file must not hide why the run stopped.
 */
export async function removeAutomaticBackup(directory: BackupDirectory, fileName: string): Promise<void> {
  for (const name of [fileName, `${fileName}.complete.json`]) {
    try { await directory.removeEntry(name); } catch { /* Not written yet, or the folder is no longer writable. */ }
  }
}

async function writeVerifiedFiles(
  directory: BackupDirectory,
  archive: Blob,
  backup: AutomaticBackupIdentity & { fileName: string; exportedAt: number },
  signal?: AbortSignal,
): Promise<CompletedAutomaticBackup> {
  let handle: BackupFile;
  try {
    handle = await writeFile(directory, backup.fileName, archive, signal);
  } catch (error) {
    throw folderError("write-failed", error);
  }
  try {
    const saved = await handle.getFile();
    await verifyBytes(archive, saved, signal);
    await validateKeepallArchive(saved);
  } catch (error) {
    throw folderError("saved-unverified", error);
  }
  const completed: CompletedAutomaticBackup = { ...backup, completedAt: Date.now(), byteLength: archive.size };
  try {
    const marker = await writeFile(directory, `${backup.fileName}.complete.json`, JSON.stringify({ format: "keepall-automatic-backup", version: 1, ...completed }), signal);
    if (!matchesRecord(JSON.parse(await (await marker.getFile()).text()), completed)) {
      throw new Error("Backup completion record could not be verified");
    }
  } catch (error) {
    throw folderError("receipt-failed", error);
  }
  return completed;
}

function requireOwnFileName(completed: CompletedAutomaticBackup) {
  if (completed.fileName !== automaticBackupFileName(completed, completed.exportedAt)) {
    throw new Error("Backup filename does not match its identity");
  }
}

async function verifyCompletedBackup(directory: BackupDirectory, completed: CompletedAutomaticBackup) {
  const marker = await (await directory.getFileHandle(`${completed.fileName}.complete.json`)).getFile();
  if (marker.size > 4096 || !matchesRecord(JSON.parse(await marker.text()), completed)) {
    throw new Error("Backup completion record is missing or changed");
  }
  const archive = await (await directory.getFileHandle(completed.fileName)).getFile();
  if (archive.size !== completed.byteLength) throw new Error("Completed backup size has changed");
  const metadata = await readAutomaticBackupMetadata(archive);
  if (metadata.exportedAt !== completed.exportedAt || metadata.automaticBackup?.libraryId !== completed.libraryId ||
      metadata.automaticBackup.snapshotId !== completed.snapshotId) {
    throw new Error("Completed backup identity has changed");
  }
}

/**
 * Call only after a new verified backup; the caller serializes jobs across tabs. `completed` lists backups
 * in the order they were written, and the last three are kept. Records whose archive is
 * gone are forgotten, so a backup deleted by hand doesn't stop cleanup. Any other problem deletes nothing.
 */
export async function pruneAutomaticBackups(
  directory: BackupDirectory,
  libraryId: string,
  completed: CompletedAutomaticBackup[],
  canPrune?: () => Promise<boolean>,
): Promise<{ backups: CompletedAutomaticBackup[]; cleanupError: Error | null }> {
  /** Archives that are no longer in the folder: already missing, or removed here. */
  const gone = new Set<string>();
  try {
    await requirePermission(directory);
    // Newest first by the order they were written. Their dates come from a clock that may have been wrong.
    const ownBackups = completed.filter((backup) => backup.libraryId === libraryId).reverse();
    if (new Set(ownBackups.map((backup) => backup.fileName)).size !== ownBackups.length) {
      throw new Error("Backup history contains duplicate filenames");
    }
    if (ownBackups.length <= 3) return { backups: completed, cleanupError: null };
    ownBackups.forEach(requireOwnFileName);
    for (const backup of ownBackups) {
      if (!await fileExists(directory, backup.fileName)) gone.add(backup.fileName);
    }
    const existing = ownBackups.filter((backup) => !gone.has(backup.fileName));
    // Verify every retained and removable record before deleting any archive.
    if (existing.length > 3) for (const backup of existing) await verifyCompletedBackup(directory, backup);
    for (const backup of existing.slice(3)) {
      if (canPrune && !await canPrune()) break;
      await directory.removeEntry(backup.fileName);
      gone.add(backup.fileName);
      await directory.removeEntry(`${backup.fileName}.complete.json`);
    }
    return { backups: completed.filter((backup) => !gone.has(backup.fileName)), cleanupError: null };
  } catch (error) {
    return {
      backups: completed.filter((backup) => !gone.has(backup.fileName)),
      cleanupError: error instanceof Error ? error : new Error("Could not clean up older backups"),
    };
  }
}
