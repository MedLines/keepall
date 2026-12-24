import { Blob as NodeBlob } from "node:buffer";
import { exportKeepallArchive, importKeepallArchiveMerge } from "@/persistence/backup-archive";
import { getDb } from "@/persistence/db";

type Rows = Map<string, unknown[]>;

async function readRows(): Promise<Rows> {
  return new Map(await Promise.all(getDb().tables.map(async (table) => [table.name, await table.toArray()] as const)));
}

async function writeRows(rows: Rows) {
  const db = getDb();
  await db.transaction("rw", db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
      await table.bulkAdd(rows.get(table.name) ?? []);
    }
  });
}

/** The device whose library the database holds now. */
let inDatabase: { rows: Rows } | undefined;

/**
 * One of several libraries in a test. They take turns in the one database, and exchange real backup files. jsdom's
 * Blob doesn't survive fake-indexeddb, so a test with videos also needs `vi.stubGlobal("Blob", Blob)` with Node's.
 */
export function createDevice() {
  const self = { rows: new Map() as Rows };
  const use = async <T>(task: () => Promise<T>): Promise<T> => {
    if (inDatabase !== self) {
      if (inDatabase) inDatabase.rows = await readRows();
      inDatabase = undefined;
      await writeRows(self.rows);
      inDatabase = self;
    }
    return task();
  };
  const backup = () => use(async () => new NodeBlob([new Uint8Array(await (await exportKeepallArchive()).arrayBuffer())]) as unknown as Blob);
  const mergeFile = (file: Blob) => use(async () => (await importKeepallArchiveMerge(file)).summary);
  return {
    /** Runs `task` with this device's library in the database, and leaves it there until another device's turn. */
    use, backup, mergeFile,
    merge: async (from: { backup: () => Promise<Blob> }) => mergeFile(await from.backup()),
  };
}

export type Device = ReturnType<typeof createDevice>;
