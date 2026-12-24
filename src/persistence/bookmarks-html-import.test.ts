import { beforeEach, describe, expect, test, vi } from "vitest";
import { assignCollectionToItem, createLink, createNote, listItems, listTrashedItems } from "./items";
import * as items from "./items";
import { createCollection, listCollections } from "./collections";
import * as collections from "./collections";
import { createTag, listTags } from "./tags";
import * as tags from "./tags";
import { deleteKeepallDatabase, getDb } from "./db";
import { BookmarksHtmlImportInterruptedError, importBookmarksHtmlMerge, undoBookmarksHtmlImport } from "./bookmarks-html-import";

const SAMPLE = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<DL><p>
  <DT><A HREF="https://new.example/">New link</A>
  <DT><H3>Reading</H3>
  <DL><p>
    <DT><A HREF="https://nested.example/" TAGS="read">Nested</A>
  </DL><p>
</DL><p>`;

describe("importBookmarksHtmlMerge", () => {
  beforeEach(async () => {
    await deleteKeepallDatabase();
  });

  test("canceling keeps completed bookmarks with their organization and stops remaining rows", async () => {
    const controller = new AbortController();
    const summary = await importBookmarksHtmlMerge(SAMPLE, {
      collectionPolicy: "keep", signal: controller.signal,
      onProgress: done => { if (done === 1) controller.abort(); },
    });
    expect(summary).toMatchObject({ added: 1, merged: 0, skipped: 0, cancelled: true });
    expect((await getDb().items.toArray()).map(item => item.type === "link" ? item.url : "")).toEqual(["https://new.example/"]);
    expect(await getDb().collections.count()).toBe(0);
    expect(await getDb().tags.count()).toBe(0);
  });

  test("adds new links with leaf collection and tags", async () => {
    const summary = await importBookmarksHtmlMerge(SAMPLE, {
      collectionPolicy: "unsorted-only",
    });

    expect(summary).toMatchObject({ added: 2, merged: 0, skipped: 0 });
    const collections = await listCollections();
    expect(collections.map((c) => c.name)).toEqual(["Reading"]);
    const tags = await listTags();
    expect(tags.map((t) => t.name)).toEqual(["read"]);
  });

  test("merges same URL twice and skips invalid rows", async () => {
    await importBookmarksHtmlMerge(SAMPLE, { collectionPolicy: "keep" });
    const second = await importBookmarksHtmlMerge(SAMPLE, {
      collectionPolicy: "keep",
    });
    expect(second).toMatchObject({ added: 0, merged: 2, skipped: 0 });

    const bad = `<DL><p>
      <DT><A HREF="javascript:alert(1)">Bad</A>
      <DT><A HREF="https://ok.example/">OK</A>
    </DL>`;
    const mixed = await importBookmarksHtmlMerge(bad, {
      collectionPolicy: "keep",
    });
    expect(mixed.added).toBe(1);
    expect(mixed.skipped).toBe(1);
    expect(mixed.skippedRows[0]?.reason).toContain("Invalid");
  });

  test("keeps two local servers on different ports apart", async () => {
    const html = `<DL><p>
      <DT><A HREF="http://localhost:3000/">App</A>
      <DT><A HREF="http://localhost:8080/">Admin</A>
    </DL><p>`;
    expect(await importBookmarksHtmlMerge(html, { collectionPolicy: "keep" })).toMatchObject({ added: 2, merged: 0, skipped: 0 });
    expect((await listItems()).map((item) => item.type === "link" ? item.url : "").sort()).toEqual(["http://localhost:3000/", "http://localhost:8080/"]);
    expect(await importBookmarksHtmlMerge(html, { collectionPolicy: "keep" })).toMatchObject({ added: 0, merged: 2, skipped: 0 });
  });

  test("saves an escaped query as the real address and finds it again", async () => {
    const saved = await createLink({ url: "https://s.com/?x=1&y=2", title: "Saved from the page" });
    const html = `<DL><p>
      <DT><A HREF="https://s.com/?a=1&amp;b=2">Escaped</A>
      <DT><A HREF="https://s.com/?x=1&amp;y=2">Already saved</A>
    </DL><p>`;
    const first = await importBookmarksHtmlMerge(html, { collectionPolicy: "keep" });
    expect(first).toMatchObject({ added: 1, merged: 1, skipped: 0 });
    expect(first.addedLinkIds).not.toContain(saved.id);
    expect((await listItems()).map((item) => item.type === "link" ? item.url : "").sort()).toEqual(["https://s.com/?a=1&b=2", "https://s.com/?x=1&y=2"]);
    // The same bookmarks written without escaping, as Chrome does.
    expect(await importBookmarksHtmlMerge(html.replaceAll("&amp;", "&"), { collectionPolicy: "keep" })).toMatchObject({ added: 0, merged: 2, skipped: 0 });
  });

  test("refuses a script address hidden behind entities", async () => {
    const html = `<DL><p>
      <DT><A HREF="javascript&#58;alert(1)">A</A>
      <DT><A HREF="&#x6A;avascript:alert(1)">B</A>
      <DT><A HREF="java&#10;script:alert(1)">C</A>
      <DT><A HREF="data&#58;text/html,hi">D</A>
    </DL><p>`;
    expect(await importBookmarksHtmlMerge(html, { collectionPolicy: "keep" })).toMatchObject({ added: 0, merged: 0, skipped: 4 });
    expect(await listItems()).toEqual([]);
  });

  test("keep policy does not move an already filed link", async () => {
    const { assignCollectionToItem } = await import("./items");
    const { createCollection } = await import("./collections");

    const existing = await createLink({
      url: "https://nested.example/",
      title: "Local",
    });
    const reading = await createCollection({ name: "Local collection" });
    await assignCollectionToItem(existing.id, reading.id);

    await importBookmarksHtmlMerge(SAMPLE, { collectionPolicy: "keep" });

    const { findLinkByNormalizedUrl } = await import("./items");
    const link = await findLinkByNormalizedUrl("https://nested.example/");
    expect(link?.collectionIds).toEqual([reading.id]);
  });

  test("apply policy moves an existing link to the HTML folder", async () => {
    await createLink({
      url: "https://nested.example/",
      title: "Local",
    });

    await importBookmarksHtmlMerge(SAMPLE, { collectionPolicy: "apply" });

    const collections = await listCollections();
    const reading = collections.find((c) => c.name === "Reading");
    expect(reading).toBeDefined();

    const { listItems, findLinkByNormalizedUrl } = await import("./items");
    const link = await findLinkByNormalizedUrl("https://nested.example/");
    expect(link?.collectionIds).toEqual([reading!.id]);
  });
});

describe("undoBookmarksHtmlImport", () => {
  beforeEach(async () => {
    await deleteKeepallDatabase();
  });

  test("reports what it created, and undo takes it all away", async () => {
    const summary = await importBookmarksHtmlMerge(SAMPLE, { collectionPolicy: "keep" });
    expect(summary.createdCollectionIds).toEqual([(await listCollections())[0].id]);
    expect(summary.createdTagIds).toEqual([(await listTags())[0].id]);
    await undoBookmarksHtmlImport(summary);
    expect(await listItems()).toEqual([]);
    expect(await listTrashedItems()).toHaveLength(2);
    expect(await listCollections()).toEqual([]);
    expect(await listTags()).toEqual([]);
  });

  test("keeps a collection or tag that existed before, or that another item now uses", async () => {
    await createTag({ name: "read" });
    const summary = await importBookmarksHtmlMerge(SAMPLE, { collectionPolicy: "keep" });
    expect(summary.createdTagIds).toEqual([]);
    const reading = (await listCollections())[0];
    const own = await createNote({ content: "Mine" });
    await assignCollectionToItem(own.id, reading.id);
    await undoBookmarksHtmlImport(summary);
    expect((await listCollections()).map((collection) => collection.id)).toEqual([reading.id]);
    expect(await listTags()).toHaveLength(1);
    expect((await listItems()).map((item) => item.id)).toEqual([own.id]);
  });

  test("a collection already deleted, as in another tab, counts as removed", async () => {
    const summary = await importBookmarksHtmlMerge(SAMPLE, { collectionPolicy: "keep" });
    await undoBookmarksHtmlImport({ ...summary, createdCollectionIds: [...summary.createdCollectionIds, "gone"] });
    expect(await listCollections()).toEqual([]);
  });

  test("a collection and tag another tab deletes midway never keep the rest", async () => {
    const summary = await importBookmarksHtmlMerge(`<!DOCTYPE NETSCAPE-Bookmark-file-1>
<DL><p>
  <DT><H3>One</H3><DL><p><DT><A HREF="https://one.example/" TAGS="a">One</A></DL><p>
  <DT><H3>Two</H3><DL><p><DT><A HREF="https://two.example/" TAGS="b">Two</A></DL><p>
</DL><p>`, { collectionPolicy: "keep" });
    expect(summary.createdCollectionIds).toHaveLength(2);
    expect(summary.createdTagIds).toHaveLength(2);
    // Lists read before the other tab's delete still name the rows it removes.
    const staleCollections = await listCollections();
    const staleTags = await listTags();
    vi.spyOn(collections, "listCollections").mockResolvedValue(staleCollections);
    vi.spyOn(tags, "listTags").mockResolvedValue(staleTags);
    const trashed = items.listTrashedItems;
    vi.spyOn(items, "listTrashedItems").mockImplementationOnce(async () => {
      await getDb().collections.delete(summary.createdCollectionIds[0]);
      await getDb().tags.delete(summary.createdTagIds[0]);
      return trashed();
    });
    await undoBookmarksHtmlImport(summary);
    vi.restoreAllMocks();
    expect(await listCollections()).toEqual([]);
    expect(await listTags()).toEqual([]);
  });

  test("an import that fails partway reports what it wrote, so it can be undone", async () => {
    await createCollection({ name: "Unrelated" });
    const assign = vi.spyOn(items, "assignTagToItem").mockRejectedValueOnce(new Error("disk full"));
    const caught = await importBookmarksHtmlMerge(SAMPLE, { collectionPolicy: "keep" }).catch((error: unknown) => error);
    assign.mockRestore();
    expect(caught).toBeInstanceOf(BookmarksHtmlImportInterruptedError);
    const { summary } = caught as BookmarksHtmlImportInterruptedError;
    expect(summary.added).toBe(2);
    await undoBookmarksHtmlImport(summary);
    expect(await listItems()).toEqual([]);
    expect((await listCollections()).map((collection) => collection.name)).toEqual(["Unrelated"]);
  });
});
