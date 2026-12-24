import { Blob as NodeBlob } from "node:buffer";
import { TextReader, Uint8ArrayWriter, ZipWriter } from "@zip.js/zip.js";
import { expect, test } from "vitest";
import { automaticBackupFileName } from "@/domain/automatic-backup";
import { buildNote } from "@/domain/note";
import { getDb } from "./db";
import { exportKeepallArchive, importKeepallArchiveReplace } from "./backup-archive";
import {
  pruneAutomaticBackups,
  writeAutomaticBackup,
  type BackupDirectory,
  type CompletedAutomaticBackup,
} from "./backup-folder";

const libraryId = "11111111-1111-4111-8111-111111111111";
const otherLibraryId = "22222222-2222-4222-8222-222222222222";

async function readableBlob(blob: Blob): Promise<Blob> {
  const bytes = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
  return new NodeBlob([bytes], { type: blob.type }) as unknown as Blob;
}

function folder() {
  const files = new Map<string, Blob>();
  let permission: PermissionState = "granted";
  let failure: "write" | "close" | "read" | "corrupt" | "marker" | "remove" | "permission" | null = null;
  let unreadable: string | null = null;
  let onWrite: (() => void) | undefined;
  const aborted: string[] = [];
  const directory: BackupDirectory = {
    async queryPermission() { return permission; },
    async getFileHandle(name, options) {
      if (!files.has(name)) {
        if (!options?.create) throw new DOMException("Missing file", "NotFoundError");
        files.set(name, new NodeBlob([]) as unknown as Blob);
      }
      return {
        async getFile() {
          if (failure === "read" || name === unreadable) throw new DOMException("Cannot read", "NotReadableError");
          return files.get(name)!;
        },
        async createWritable() {
          let pending: Blob | undefined;
          return {
            async write(data) {
              onWrite?.();
              if (failure === "permission") throw new DOMException("Permission lost", "NotAllowedError");
              if (failure === "write" || (failure === "marker" && name.endsWith(".complete.json"))) {
                throw new DOMException("Disk full", "QuotaExceededError");
              }
              if (typeof data === "string") pending = new NodeBlob([data]) as unknown as Blob;
              else if (data instanceof NodeBlob) pending = data as unknown as Blob;
              else throw new Error("Expected readable Blob or string");
            },
            async close() {
              if (failure === "close") throw new DOMException("Disk full", "QuotaExceededError");
              if (!pending) throw new Error("Nothing was written");
              if (failure === "corrupt") {
                const bytes = new Uint8Array(await pending.arrayBuffer());
                bytes[bytes.length - 1] ^= 1;
                pending = new NodeBlob([bytes]) as unknown as Blob;
              }
              files.set(name, pending);
            },
            async abort() { aborted.push(name); },
          };
        },
      };
    },
    async removeEntry(name) {
      if (failure === "remove") throw new DOMException("Permission lost", "NotAllowedError");
      if (!files.delete(name)) throw new DOMException("Missing file", "NotFoundError");
    },
  };
  return {
    directory, files, aborted,
    setPermission(value: PermissionState) { permission = value; },
    fail(value: typeof failure) { failure = value; },
    denyReading(name: string) { unreadable = name; },
    onWrite(callback: () => void) { onWrite = callback; },
  };
}

async function archive(exportedAt = 123, id = libraryId) {
  const identity = { libraryId: id, snapshotId: crypto.randomUUID() };
  const blob = await readableBlob(await exportKeepallArchive(exportedAt, identity));
  return { blob, identity };
}

test("writes a restorable ZIP and a completion record without changing the live library", async () => {
  const note = buildNote({ content: "Keep this original" });
  await getDb().items.put(note);
  const destination = folder();
  const { blob, identity } = await archive();
  const replacement = buildNote({ content: "Edited while writing" });
  await getDb().items.put(replacement);

  const result = await writeAutomaticBackup(destination.directory, blob, identity);

  expect(result).toMatchObject({ ...identity, exportedAt: 123, byteLength: blob.size });
  const current = await getDb().items.toArray();
  expect(current).toHaveLength(2);
  expect(current).toEqual(expect.arrayContaining([note, replacement]));
  const marker = destination.files.get(`${result.fileName}.complete.json`)!;
  expect(JSON.parse(await marker.text())).toMatchObject({ format: "keepall-automatic-backup", version: 1, ...result });
  await getDb().items.clear();
  await importKeepallArchiveReplace(destination.files.get(result.fileName)!);
  expect(await getDb().items.toArray()).toEqual([note]);
});

test.each(["prompt", "denied"] as const)("permission %s requires reconnect without creating a file", async (permission) => {
  const destination = folder();
  destination.setPermission(permission);
  const { blob, identity } = await archive();
  await expect(writeAutomaticBackup(destination.directory, blob, identity))
    .rejects.toMatchObject({ code: "permission-required" });
  expect(destination.files.size).toBe(0);
});

test.each(["write", "close", "read", "corrupt", "marker"] as const)("%s failure preserves completed backups and does not report success", async (failure) => {
  const destination = folder();
  const first = await archive();
  const completed = await writeAutomaticBackup(destination.directory, first.blob, first.identity);
  const previous = destination.files.get(completed.fileName);
  const next = await archive(456);
  destination.fail(failure);

  await expect(writeAutomaticBackup(destination.directory, next.blob, next.identity)).rejects.toThrow();
  expect(destination.files.get(completed.fileName)).toBe(previous);
  expect(JSON.parse(await destination.files.get(`${completed.fileName}.complete.json`)!.text())).toMatchObject(completed);
  expect([...destination.files.values()].filter((file) => file.size > 0).length).toBeGreaterThanOrEqual(2);
  if (failure === "write" || failure === "close" || failure === "marker") expect(destination.aborted).toHaveLength(1);
});

test("aborting an in-flight write leaves no files", async () => {
  const destination = folder();
  const controller = new AbortController();
  destination.onWrite(() => controller.abort());
  const { blob, identity } = await archive();

  const failure = await writeAutomaticBackup(destination.directory, blob, identity, controller.signal).catch((error: unknown) => error);
  expect(controller.signal.aborted).toBe(true);
  expect(failure).toBe(controller.signal.reason);
  expect(destination.aborted).toHaveLength(1);
  expect(destination.files.size).toBe(0);
});

test("permission lost during writing reports that the folder needs reconnecting", async () => {
  const destination = folder();
  const { blob, identity } = await archive();
  destination.fail("permission");
  await expect(writeAutomaticBackup(destination.directory, blob, identity))
    .rejects.toMatchObject({ code: "permission-required" });
  expect([...destination.files.keys()].some((name) => name.endsWith(".complete.json"))).toBe(false);
});

test("a colliding filename is preserved", async () => {
  const destination = folder();
  const { blob, identity } = await archive();
  const completed = await writeAutomaticBackup(destination.directory, blob, identity);
  const previous = new Map(destination.files);
  await expect(writeAutomaticBackup(destination.directory, blob, identity)).rejects.toMatchObject({ code: "file-exists" });
  expect(destination.files).toEqual(previous);
  expect(destination.files.get(completed.fileName)).toBe(blob);
});

test("a wrong library identity or invalid ZIP cannot create a completed backup", async () => {
  const destination = folder();
  const { blob, identity } = await archive();
  await expect(writeAutomaticBackup(destination.directory, blob, { ...identity, libraryId: otherLibraryId }))
    .rejects.toMatchObject({ code: "verification-failed" });
  await expect(writeAutomaticBackup(destination.directory, new NodeBlob(["Not a ZIP"]) as unknown as Blob, identity))
    .rejects.toMatchObject({ code: "verification-failed" });
  expect([...destination.files.keys()].some((name) => name.endsWith(".complete.json"))).toBe(false);
});

test("an archive with valid ownership metadata but invalid library contents is removed and never gets a completion record", async () => {
  const destination = folder();
  const identity = { libraryId, snapshotId: crypto.randomUUID() };
  const writer = new ZipWriter(new Uint8ArrayWriter());
  await writer.add("manifest.json", new TextReader(JSON.stringify({
    format: "keepall", version: 8, exportedAt: 123, automaticBackup: identity,
    items: [{ type: "unknown" }], tags: [], collections: [], assets: [], videos: [], thumbnails: [],
    preferences: { pinnedCollectionIds: [] },
  })));
  const invalid = new NodeBlob([new Uint8Array(await writer.close())]) as unknown as Blob;
  await expect(writeAutomaticBackup(destination.directory, invalid, identity))
    .rejects.toMatchObject({ code: "verification-failed" });
  expect(destination.files.size).toBe(0);
});

test.each(["corrupt", "read"] as const)("an archive that fails its own check after a %s failure is removed, and nothing else is", async (failure) => {
  const destination = folder();
  const first = await archive();
  await writeAutomaticBackup(destination.directory, first.blob, first.identity);
  destination.files.set("family.txt", new NodeBlob(["Personal file"]) as unknown as Blob);
  const before = new Map(destination.files);
  const next = await archive(456);
  destination.fail(failure);

  await expect(writeAutomaticBackup(destination.directory, next.blob, next.identity)).rejects.toMatchObject({ code: "verification-failed" });
  expect(destination.files).toEqual(before);
});

test("a failed check is still reported when its archive cannot be removed", async () => {
  const destination = folder();
  const { blob, identity } = await archive();
  destination.fail("corrupt");
  destination.directory.removeEntry = async () => { throw new DOMException("Permission lost", "NotAllowedError"); };
  await expect(writeAutomaticBackup(destination.directory, blob, identity)).rejects.toMatchObject({ code: "verification-failed" });
  expect(destination.files.size).toBe(1);
});

async function completedBackups(destination: ReturnType<typeof folder>) {
  const backups: CompletedAutomaticBackup[] = [];
  for (let exportedAt = 1; exportedAt <= 5; exportedAt += 1) {
    const { blob, identity } = await archive(exportedAt);
    backups.push(await writeAutomaticBackup(destination.directory, blob, identity));
  }
  return backups;
}

test("retains the newest three and protects unrelated, manual, incomplete, and other-library files", async () => {
  const destination = folder();
  const backups = await completedBackups(destination);
  const other = await archive(99, otherLibraryId);
  const otherBackup = await writeAutomaticBackup(destination.directory, other.blob, other.identity);
  // What an interrupted run left behind before runs cleaned up after themselves.
  const incomplete = await archive(100);
  destination.files.set(automaticBackupFileName(incomplete.identity, 100), incomplete.blob);
  destination.files.set("manual.keepall.zip", await readableBlob(await exportKeepallArchive()));
  destination.files.set("family.txt", new NodeBlob(["Personal file"]) as unknown as Blob);
  const before = new Map(destination.files);

  const result = await pruneAutomaticBackups(destination.directory, libraryId, [...backups, otherBackup]);

  expect(result.cleanupError).toBeNull();
  expect(result.backups.map((backup) => backup.fileName).sort())
    .toEqual([...backups.slice(2), otherBackup].map((backup) => backup.fileName).sort());
  for (const [name, value] of before) {
    const removed = backups.slice(0, 2).some((backup) => name === backup.fileName || name === `${backup.fileName}.complete.json`);
    if (removed) expect(destination.files.has(name)).toBe(false);
    else expect(destination.files.get(name)).toBe(value);
  }
});

test.each(["missing marker", "changed marker", "changed archive", "unsafe name", "unverified newest"] as const)("retention refuses %s without deleting files", async (failure) => {
  const destination = folder();
  const backups = await completedBackups(destination);
  const oldest = backups[0];
  if (failure === "missing marker") destination.files.delete(`${oldest.fileName}.complete.json`);
  if (failure === "changed marker") destination.files.set(`${oldest.fileName}.complete.json`, new NodeBlob(["{}"]) as unknown as Blob);
  if (failure === "changed archive") {
    const manual = await readableBlob(await exportKeepallArchive());
    const padding = new Uint8Array(oldest.byteLength - manual.size);
    destination.files.set(oldest.fileName, new NodeBlob([manual as unknown as NodeBlob, padding]) as unknown as Blob);
  }
  if (failure === "unsafe name") backups[0] = { ...oldest, fileName: "family.txt" };
  if (failure === "unverified newest") destination.files.delete(`${backups[4].fileName}.complete.json`);
  const before = new Map(destination.files);

  const result = await pruneAutomaticBackups(destination.directory, libraryId, backups);

  expect(result.cleanupError).toBeTruthy();
  expect(destination.files).toEqual(before);
  expect(result.backups).toEqual(backups);
});

test("cleanup failure preserves the new completed backup and reports a separate warning", async () => {
  const destination = folder();
  const backups = await completedBackups(destination);
  const before = new Map(destination.files);
  destination.fail("remove");
  const result = await pruneAutomaticBackups(destination.directory, libraryId, backups);
  expect(result.cleanupError).toBeTruthy();
  expect(result.backups).toEqual(backups);
  expect(destination.files).toEqual(before);
});

test("duplicate history records cannot cause a retained backup to be removed", async () => {
  const destination = folder();
  const backups = (await completedBackups(destination)).slice(2);
  const before = new Map(destination.files);
  const result = await pruneAutomaticBackups(destination.directory, libraryId, [...backups, backups[2]]);
  expect(result.cleanupError).toBeTruthy();
  expect(destination.files).toEqual(before);
});

test("retention stops before deleting files when the connection has been disabled", async () => {
  const destination = folder();
  const backups = await completedBackups(destination);
  const before = new Map(destination.files);
  const result = await pruneAutomaticBackups(destination.directory, libraryId, backups, async () => false);
  expect(result.cleanupError).toBeNull();
  expect(result.backups).toEqual(backups);
  expect(destination.files).toEqual(before);
});

const fileNames = (backups: CompletedAutomaticBackup[]) => backups.map((backup) => backup.fileName);
const zipNames = (destination: ReturnType<typeof folder>) => [...destination.files.keys()].filter((name) => name.endsWith(".keepall.zip")).sort();

test("a backup deleted by hand is forgotten and cleanup keeps the newest three that exist", async () => {
  const destination = folder();
  const backups = await completedBackups(destination);
  destination.files.delete(backups[0].fileName);

  const result = await pruneAutomaticBackups(destination.directory, libraryId, backups);

  expect(result.cleanupError).toBeNull();
  expect(fileNames(result.backups)).toEqual(fileNames(backups.slice(2)));
  expect(zipNames(destination)).toEqual(fileNames(backups.slice(2)).sort());
});

test("a missing recent backup does not count toward the three kept", async () => {
  const destination = folder();
  const backups = await completedBackups(destination);
  destination.files.delete(backups[3].fileName);
  destination.files.delete(`${backups[3].fileName}.complete.json`);

  const result = await pruneAutomaticBackups(destination.directory, libraryId, backups);

  const kept = [backups[1], backups[2], backups[4]];
  expect(result.cleanupError).toBeNull();
  expect(fileNames(result.backups)).toEqual(fileNames(kept));
  expect(zipNames(destination)).toEqual(fileNames(kept).sort());
});

test("nothing is deleted when missing backups leave three or fewer", async () => {
  const destination = folder();
  const backups = await completedBackups(destination);
  destination.files.delete(backups[0].fileName);
  destination.files.delete(backups[4].fileName);
  const before = new Map(destination.files);

  const result = await pruneAutomaticBackups(destination.directory, libraryId, backups);

  expect(result.cleanupError).toBeNull();
  expect(fileNames(result.backups)).toEqual(fileNames(backups.slice(1, 4)));
  expect(destination.files).toEqual(before);
});

test.each(["unreadable archive", "changed archive", "lost permission"] as const)("a missing backup does not let cleanup delete past an %s", async (failure) => {
  const destination = folder();
  const backups = await completedBackups(destination);
  destination.files.delete(backups[0].fileName);
  if (failure === "unreadable archive") destination.denyReading(backups[1].fileName);
  if (failure === "changed archive") destination.files.set(backups[1].fileName, new NodeBlob(["Changed"]) as unknown as Blob);
  if (failure === "lost permission") destination.setPermission("denied");
  const before = new Map(destination.files);

  const result = await pruneAutomaticBackups(destination.directory, libraryId, backups);

  expect(result.cleanupError).toBeTruthy();
  expect(destination.files).toEqual(before);
  expect(fileNames(result.backups)).toEqual(expect.arrayContaining(fileNames(backups.slice(1))));
});

test("the newest three written are kept even when the clock was ahead for the older ones", async () => {
  const destination = folder();
  const backups: CompletedAutomaticBackup[] = [];
  for (const exportedAt of [9_001, 9_002, 9_003, 9_004, 5]) {
    const { blob, identity } = await archive(exportedAt);
    backups.push(await writeAutomaticBackup(destination.directory, blob, identity));
  }

  const result = await pruneAutomaticBackups(destination.directory, libraryId, backups);

  expect(result.cleanupError).toBeNull();
  expect(fileNames(result.backups)).toEqual(fileNames(backups.slice(2)));
  expect(zipNames(destination)).toEqual(fileNames(backups.slice(2)).sort());
});

/** A folder with one finished backup and a personal file, and the next archive to write. */
async function folderWithHistory() {
  const destination = folder();
  const first = await archive();
  await writeAutomaticBackup(destination.directory, first.blob, first.identity);
  destination.files.set("family.txt", new NodeBlob(["Personal file"]) as unknown as Blob);
  return { destination, before: new Map(destination.files), next: await archive(456) };
}

test.each(["write", "close", "marker"] as const)("a %s failure removes only the files that run created", async (failure) => {
  const { destination, before, next } = await folderWithHistory();
  destination.fail(failure);
  await expect(writeAutomaticBackup(destination.directory, next.blob, next.identity)).rejects.toMatchObject({ code: "write-failed" });
  expect(destination.files).toEqual(before);
});

test.each([["archive", 1], ["completion record", 2]])("aborting while the %s is written removes only the files that run created", async (_name, write) => {
  const { destination, before, next } = await folderWithHistory();
  const controller = new AbortController();
  let writes = 0;
  destination.onWrite(() => { writes += 1; if (writes === write) controller.abort(); });
  const failure = await writeAutomaticBackup(destination.directory, next.blob, next.identity, controller.signal).catch((error: unknown) => error);
  expect(controller.signal.aborted).toBe(true);
  expect(failure).toBe(controller.signal.reason);
  expect(writes).toBe(write);
  expect(destination.files).toEqual(before);
});

test("an abort is still reported as the abort when its files cannot be removed", async () => {
  const { destination, before, next } = await folderWithHistory();
  const controller = new AbortController();
  destination.onWrite(() => { controller.abort(); destination.fail("remove"); });
  const failure = await writeAutomaticBackup(destination.directory, next.blob, next.identity, controller.signal).catch((error: unknown) => error);
  expect(controller.signal.aborted).toBe(true);
  expect(failure).toBe(controller.signal.reason);
  for (const [name, file] of before) expect(destination.files.get(name)).toBe(file);
});
