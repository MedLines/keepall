import { createTranslator } from "use-intl/core";
import { describe, expect, it, vi } from "vitest";
import { BackupValidationError, buildKeepallBackup, parseKeepallBackup, type BackupValidationCode, type BackupValidationValues } from "@/domain/backup";
import { BACKUP_VALIDATION_CODES } from "@/domain/backup-validation";
import { DocumentValidationError, MAX_PDF_PAGES } from "@/domain/document";
import { buildImage } from "@/domain/image";
import { ImageAnalysisError, validateImageAnalysis } from "@/domain/image-analysis";
import { DEFAULT_SHORTCUTS, ShortcutValidationError, validateShortcuts } from "@/domain/keyboard-shortcuts";
import type { MissingOriginals } from "@/domain/missing-originals";
import { ar } from "@/i18n/messages/ar";
import { en } from "@/i18n/messages/en";
import { es } from "@/i18n/messages/es";
import { fr } from "@/i18n/messages/fr";
import { BackupFolderError, type BackupFolderFailureReason } from "@/persistence/backup-folder";
import { backupFailureMessage, backupFailureReason } from "@/persistence/backup-settings";
import { backupValidationReason } from "./backup-validation-reason";
import { storageQuotaWarningForImport, storageQuotaWarningText } from "./storage-quota-warning";

const translator = <N extends "BackupValidation" | "KeyboardShortcuts" | "ItemErrors" | "ItemTitles" | "BackupFolderFailure" | "BackupFolderNotice" | "StorageQuotaWarning">(namespace: N) =>
  createTranslator({ locale: "en", messages: en, namespace });
const t = translator("BackupValidation");
const shortcuts = translator("KeyboardShortcuts");
const items = translator("ItemErrors");
const titles = translator("ItemTitles");
/** Titles are isolated on screen with invisible marks, which the English message for logs leaves out. */
const withoutMarks = (text: string) => text.replace(/[\u2068\u2069]/g, "");
const reason = (error: BackupValidationError) => withoutMarks(backupValidationReason({ t, shortcuts, items, titles, locale: "en" }, error));

const missing = (text: string, inTrash = false) => ({ title: { text }, inTrash });
const missingOriginals: MissingOriginals[] = [
  { count: 1, items: [missing("Lease")], fixes: [], removal: "required" },
  { count: 1, items: [{ title: { untitled: "image" }, inTrash: true }], fixes: [], removal: "fromTrash" },
  { count: 2, items: [missing("A"), missing("B")], fixes: ["note", "article"], removal: "ifUnfixed" },
  { count: 3, items: [missing("A", true), missing("B", true), missing("C", true)], fixes: [], removal: "fromTrash" },
  { count: 4, items: [missing("A"), missing("B"), missing("C")], fixes: ["note", "image", "article"], removal: "ifUnfixed" },
  { count: 1234, items: [missing("A"), missing("B"), missing("C")], fixes: [], removal: "required" },
];

/** Large numbers check that indexes print without grouping, as the English message does. */
const samples: Partial<{ [C in BackupValidationCode]: BackupValidationValues[C][] }> = {
  "unsupported-version": [{ latest: 7 }],
  "duplicate-id": (["tag", "collection", "asset", "item"] as const).map((kind) => ({ kind, id: "id-1" })),
  "id-list-array": (["tagIds", "collectionIds", "pinnedItemIds"] as const).map((field) => ({ index: 12345, field })),
  "export-original-missing": missingOriginals,
  "id-list-entry": [{ index: 0, field: "tagIds", entryIndex: 4321 }],
};

function valuesFor(code: BackupValidationCode): object[] {
  const listed = samples[code];
  if (listed) return listed;
  const message = en.BackupValidation.reasons[code];
  return [{ ...(message.includes("{index") ? { index: 12345 } : {}), ...(message.includes("{id}") ? { id: "8c1e-asset" } : {}) }];
}

describe("backup validation reasons", () => {
  it("reads every code as its English message", () => {
    const mismatches = BACKUP_VALIDATION_CODES.flatMap((code) => valuesFor(code).flatMap((values) => {
      const error = new (BackupValidationError as new (code: BackupValidationCode, values: object) => BackupValidationError)(code, values);
      let got: string;
      try { got = reason(error); } catch (caught) { got = `throws ${String(caught)}`; }
      return got === error.message ? [] : [`${code} ${JSON.stringify(values)}: got ${JSON.stringify(got)} / expected ${JSON.stringify(error.message)}`];
    }));
    expect(mismatches).toEqual([]);
  });

  it("names items with a missing original, the rest as a count, and only the fixes that apply", () => {
    const text = (values: MissingOriginals) => reason(new BackupValidationError("export-original-missing", values));
    expect(text(missingOriginals[1])).toBe("No backup was made because an original file is missing from this item: “Image” (in Trash). To back up again, open Trash and delete it permanently.");
    expect(text(missingOriginals[4])).toBe("No backup was made because original files are missing from 4 items: “A”, “B”, “C”, and 1 more item. " +
      "For a note, edit it, remove the missing image and save. For an image, open it and replace the missing image, or remove it if the item has others. " +
      "For a saved article, open the link and choose Update saved article. If you can't fix an item, move it to Trash, then delete it permanently there.");
    expect(text(missingOriginals[5])).toContain("from 1,234 items: “A”, “B”, “C”, and 1,231 more items. To back up again, move them to Trash");
  });

  it.each([["ar", ar], ["es", es], ["fr", fr]] as const)("names items with a missing original in %s", (locale, messages) => {
    const translate = <N extends "BackupValidation" | "KeyboardShortcuts" | "ItemErrors" | "ItemTitles">(namespace: N) =>
      createTranslator({ locale, messages: messages as unknown as typeof en, namespace, onError: (error) => { throw error; } });
    const translators = {
      t: translate("BackupValidation"), shortcuts: translate("KeyboardShortcuts"), items: translate("ItemErrors"), titles: translate("ItemTitles"), locale,
    };
    for (const values of missingOriginals) {
      const error = new BackupValidationError("export-original-missing", values);
      const text = backupValidationReason(translators, error);
      for (const { title } of values.items) expect(text).toContain("text" in title ? `\u2068${title.text}\u2069` : messages.ItemTitles.untitled[title.untitled]);
      expect(text).not.toMatch(/[{}]| {2}| $/);
    }
  });

  it("has a message for every code and no others", () => {
    expect(Object.keys(en.BackupValidation.reasons).sort()).toEqual([...BACKUP_VALIDATION_CODES].sort());
  });

  it("reads wrapped shortcut errors through their own codes", () => {
    const inputs = [null, { ...DEFAULT_SHORTCUTS, capture: "Enter" }, { ...DEFAULT_SHORTCUTS, search: DEFAULT_SHORTCUTS.capture }];
    const codes = inputs.map((raw) => {
      try { validateShortcuts(raw); } catch (cause) {
        expect(cause).toBeInstanceOf(ShortcutValidationError);
        const error = new BackupValidationError("invalid-shortcuts", {}, { cause });
        expect(reason(error)).toBe(error.message);
        return (cause as ShortcutValidationError).code;
      }
      throw new Error("expected a rejection");
    });
    expect(codes).toEqual(["invalid-shortcuts", "invalid-key", "already-assigned"]);
  });

  it("reads wrapped image analysis errors through their own codes", () => {
    const inputs = [{}, [{ assetId: "other" }], [{ assetId: "a", palette: ["red"] }], [{ assetId: "a", ocr: {} }]];
    const codes = inputs.map((raw) => {
      try { validateImageAnalysis(raw, ["a"]); } catch (caught) {
        expect(caught).toBeInstanceOf(ImageAnalysisError);
        const error = new BackupValidationError("image-analysis", {}, { cause: caught });
        expect(reason(error)).toBe(error.message);
        return (caught as ImageAnalysisError).code;
      }
      throw new Error("expected a rejection");
    });
    expect(codes).toEqual(["invalid-analysis", "invalid-asset", "invalid-palette", "invalid-text"]);
    for (const code of codes) expect(Object.keys(en.ItemErrors.imageAnalysis)).toContain(code);
  });

  it("reads a document's own rejection through its code and falls back when there is none", () => {
    for (const code of ["document-file", "document-original-invalid"] as const) {
      const wrapped = new BackupValidationError(code, {}, { cause: new DocumentValidationError("invalid-filename", "Use a valid document filename.") });
      expect(reason(wrapped)).toBe("Use a valid document filename.");
      const bare = new BackupValidationError(code, {}, { cause: "not an error" });
      expect(reason(bare)).toBe(bare.message);
    }
  });

  describe("real backup rejections", () => {
    const asset = { id: "a1", mimeType: "image/png", byteLength: 1, dataBase64: "AQ==", createdAt: 1 };
    const document = (sourceFileName: string) => ({
      id: "d1", type: "document", format: "text", title: "Notes", sourceFileName, assetId: "d1-original",
      noteContent: "", tagIds: [], collectionIds: [], createdAt: 1, updatedAt: 1,
    });

    function rejection(items: unknown[], assets = [asset]): BackupValidationError {
      const backup = buildKeepallBackup({ items: items as never, tags: [], collections: [], assets, exportedAt: 1 });
      try { parseKeepallBackup(JSON.parse(JSON.stringify(backup)), new Set(["d1-original"])); } catch (error) {
        expect(error).toBeInstanceOf(BackupValidationError);
        return error as BackupValidationError;
      }
      throw new Error("expected a rejection");
    }

    it.each([
      ["bad/name.txt", "Use a valid document filename."],
      ["x.exe", "Use a .txt, .md, or .pdf file."],
    ])("reads a document named %s through its cause", (fileName, expected) => {
      const error = rejection([document(fileName)], []);
      expect(error.code).toBe("document-file");
      expect(reason(error)).toBe(expected);
      expect(reason(error)).toBe(error.message);
    });

    it("reads an image analysis for an unknown asset through its cause", () => {
      const error = rejection([{ ...buildImage({ assetId: "a1" }), analysis: [{ assetId: "zz" }] }]);
      expect(error.code).toBe("image-analysis");
      expect(reason(error)).toBe("Image analysis needs a unique gallery asset");
      expect(reason(error)).toBe(error.message);
    });

    it("groups the page limit of a PDF original as the English message does", () => {
      expect(MAX_PDF_PAGES).toBe(1000);
      const cause = new DocumentValidationError("pdf-too-many-pages", "PDFs must have 1,000 pages or fewer.");
      const error = new BackupValidationError("document-original-invalid", {}, { cause });
      expect(reason(error)).toBe("PDFs must have 1,000 pages or fewer.");
      expect(reason(error)).toBe(error.message);
    });
  });
});

describe("folder backup failures", () => {
  const failure = translator("BackupFolderFailure");
  const reasons = Object.keys(en.BackupFolderFailure).filter((key) => key !== "unknown") as BackupFolderFailureReason[];

  it("reads every reason as its English message", () => {
    const mismatches = reasons.flatMap((key) => {
      const error = new BackupFolderError(key);
      const got = { reason: backupFailureReason(error), message: failure(key), shown: backupFailureMessage(error) };
      const expected = { reason: key, message: error.message, shown: error.message };
      return JSON.stringify(got) === JSON.stringify(expected) ? [] : [`${key}: got ${JSON.stringify(got)} / expected ${JSON.stringify(expected)}`];
    });
    expect(reasons.length).toBeGreaterThan(0);
    expect(mismatches).toEqual([]);
  });

  it("keeps the reasons that come from the library itself", () => {
    const errors = [new BackupValidationError("export-manifest-size"), new BackupValidationError("export-original-missing", missingOriginals[0])];
    for (const error of errors) {
      expect(backupFailureReason(error)).toBe(error.code);
      expect(backupFailureMessage(error)).toBe(error.message);
    }
    expect(backupFailureReason(new BackupValidationError("archive-entries"))).toBe("unknown");
  });

  it("maps anything else to the generic failure", () => {
    expect(backupFailureReason(new Error("Disk full"))).toBe("unknown");
    expect(failure("unknown")).toBe(backupFailureMessage(new Error("Disk full")));
  });

  it("words the cleanup notice as the saved settings do", () => {
    expect(translator("BackupFolderNotice")("cleanupWarning")).toBe("Backup saved, but older backups couldn't be removed. Try Back up now again later.");
  });

  it("groups reasons under the codes callers check", () => {
    expect(new BackupFolderError("permission-required").code).toBe("permission-required");
    expect(new BackupFolderError("library-empty").code).toBe("write-failed");
  });
});

describe("storage quota warnings", () => {
  const quota = translator("StorageQuotaWarning");
  const MB = 1024 * 1024;

  async function warningFor(bytes: number, estimate?: { usage: number; quota: number }) {
    vi.stubGlobal("navigator", estimate ? { storage: { estimate: async () => estimate } } : {});
    try { return await storageQuotaWarningForImport(bytes); } finally { vi.unstubAllGlobals(); }
  }

  it("describes each warning as data", async () => {
    expect(await warningFor(60 * MB)).toEqual({ kind: "large-without-estimate" });
    expect(await warningFor(10 * MB)).toBeNull();
    expect(await warningFor(200 * MB, { usage: 100 * MB, quota: 450 * MB })).toEqual({ kind: "large" });
    expect(await warningFor(1, { usage: 899, quota: 1000 })).toEqual({ kind: "nearly-full", percent: 90 });
    expect(await warningFor(1, { usage: 0, quota: 1000 })).toBeNull();
  });

  it("formats each warning", () => {
    expect(storageQuotaWarningText(quota, { kind: "large-without-estimate" })).toBe("This import is large (50MB+). IndexedDB may run out of space on some browsers.");
    expect(storageQuotaWarningText(quota, { kind: "large" })).toBe("This import is large. You may want a backup before continuing.");
    expect(storageQuotaWarningText(quota, { kind: "nearly-full", percent: 1234 })).toBe("Storage would be about 1234% full after this import. Consider exporting a backup first.");
  });
});
