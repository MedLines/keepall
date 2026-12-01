import type { Page } from "@playwright/test";
import { pdfFixture } from "../test-support/pdf-fixture";

/** IDs of the invented items seedLibrary writes, for routes that open one. */
export const SEEDED = { note: "seed-note-0", link: "seed-link", trashed: "seed-trashed", collection: "seed-reading", pdf: "seed-pdf" } as const;

/**
 * Writes a small invented library into IndexedDB: unsorted notes, a filed link, a filed two-page PDF, a tagged note, a
 * trashed note and one open agent suggestion, so the library, item pages (the PDF one with its viewer toolbar), Quick
 * Preview, Trash, Unsorted review and /review all have content.
 * Opens "/" when the page has no origin yet and waits for the app to create its database; the caller navigates next.
 */
export async function seedLibrary(page: Page): Promise<void> {
  if (!page.url().startsWith("http")) await page.goto("/");
  await page.waitForFunction(async () => (await indexedDB.databases()).some((db) => db.name === "keepall"));
  const pdf = Array.from(pdfFixture(["Sample PDF, page one", "Sample PDF, page two"]));
  await page.evaluate(async ({ ids, pdf }) => {
    const stores = ["items", "collections", "tags", "agentProposals", "documentAssets"];
    const open = () => new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    // The app may still be creating its stores; wait until they all exist.
    let db = await open();
    for (let tries = 0; !stores.every((name) => db.objectStoreNames.contains(name)); tries++) {
      db.close();
      if (tries > 100) throw new Error("Keepall's IndexedDB stores never appeared");
      await new Promise((resolve) => setTimeout(resolve, 100));
      db = await open();
    }
    const tx = db.transaction(stores, "readwrite");
    const items = tx.objectStore("items");
    for (let i = 0; i < 4; i++) {
      items.put({ id: `seed-note-${i}`, type: "note", title: `Sample note ${i + 1}`, content: `Saved note ${i + 1}. A paragraph long enough to preview while organizing the library.`, format: "plain", createdAt: 300 - i, updatedAt: 300 - i, collectionIds: [], tagIds: i === 1 ? ["seed-tag"] : [] });
    }
    items.put({ id: ids.link, type: "link", url: "https://design.example/article", title: "Design article", description: "", previewStatus: "failed", createdAt: 400, updatedAt: 400, collectionIds: [ids.collection], tagIds: ["seed-tag"] });
    items.put({ id: ids.trashed, type: "note", title: "Trashed note", content: "In the trash.", format: "plain", createdAt: 5, updatedAt: 5, deletedAt: 6, collectionIds: [], tagIds: [] });
    // Filed, so the unsorted notes stay what Unsorted review shows.
    items.put({ id: ids.pdf, type: "document", format: "pdf", title: "Sample PDF", sourceFileName: "sample.pdf", assetId: "seed-pdf-asset", noteContent: "", createdAt: 350, updatedAt: 350, collectionIds: [ids.collection], tagIds: [] });
    tx.objectStore("documentAssets").put({ id: "seed-pdf-asset", bytes: Uint8Array.from(pdf), byteLength: pdf.length, contentHash: "seed-pdf", createdAt: 350 });
    tx.objectStore("collections").put({ id: ids.collection, name: "Reading", createdAt: 1, pinnedItemIds: [] });
    tx.objectStore("tags").put({ id: "seed-tag", name: "Design", createdAt: 1 });
    tx.objectStore("agentProposals").put({
      id: "seed-proposal", pairingId: "seed-pairing", agentName: "Example agent", status: "open", createdAt: 10, updatedAt: 10,
      requests: [{ id: "seed-request", tool: "move_to_collection", request: { kind: "move", itemIds: [ids.note], collection: "Reading" }, text: "Move Sample note 1 to Reading", seen: {}, addedAt: 10 }],
    });
    await new Promise<void>((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); });
    db.close();
  }, { ids: SEEDED, pdf });
}
