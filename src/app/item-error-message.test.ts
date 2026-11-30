import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { createTranslator } from "use-intl/core";
import { ArticleValidationError, ARTICLE_CAPTURE_CODES } from "@/domain/article";
import { CollectionValidationError } from "@/domain/collection";
import { DocumentValidationError } from "@/domain/document";
import { ImageValidationError } from "@/domain/image";
import { ImageAnalysisError } from "@/domain/image-analysis";
import { untitledItemName, type Item } from "@/domain/item";
import { TagValidationError } from "@/domain/tag";
import { VideoValidationError } from "@/domain/video";
import { UnsortedReviewError } from "@/persistence/unsorted-review";
import { en } from "@/i18n/messages/en";
import type { Translations } from "@/i18n/use-translations";
import { fileImportFailureMessage, itemErrorMessage, type ItemError } from "./item-error-message";
import { itemTitleText } from "./use-item-titles";

const t = createTranslator({ locale: "en", messages: en, namespace: "ItemErrors" }) as unknown as Translations<"ItemErrors">;

const classes = {
  ImageValidationError, DocumentValidationError, VideoValidationError, TagValidationError,
  CollectionValidationError, ArticleValidationError, UnsortedReviewError, ImageAnalysisError,
} as const;

/** Every file that raises a coded item error with its English message beside the code. */
const SOURCES = [
  "src/domain/article.ts", "src/domain/backup.ts", "src/domain/collection.ts", "src/domain/document.ts",
  "src/domain/image.ts", "src/domain/image-analysis.ts", "src/domain/tag.ts", "src/domain/video.ts",
  "src/persistence/articles.ts", "src/persistence/collections.ts", "src/persistence/documents.ts",
  "src/persistence/file-import.ts", "src/persistence/image-analysis.ts", "src/persistence/items.ts",
  "src/persistence/pdf-document.ts", "src/persistence/unsorted-review.ts",
  "src/app/image-analysis-client.ts", "src/app/prepare-local-video.ts", "src/app/use-article-capture.ts",
];

function thrown(): { name: keyof typeof classes; code: string; message: string }[] {
  const pattern = new RegExp(`new (${Object.keys(classes).join("|")})\\("([^"]+)", "((?:[^"\\\\]|\\\\.)+)"\\)`, "g");
  return SOURCES.flatMap((file) => [...readFileSync(join(process.cwd(), file), "utf8").matchAll(pattern)]
    .map(([, name, code, message]) => ({ name: name as keyof typeof classes, code, message })));
}

describe("item error messages", () => {
  const errors = thrown();

  test("finds the coded throw sites", () => {
    expect(errors.length).toBeGreaterThan(80);
  });

  test("every coded error shows the English it logs", () => {
    const mismatches = errors.flatMap(({ name, code, message }) => {
      const ErrorClass = classes[name] as unknown as new (code: string, message: string) => ItemError;
      let got: string;
      try { got = itemErrorMessage(t, new ErrorClass(code, message)); } catch (error) { got = `throws ${String(error)}`; }
      return got === message ? [] : [`${name} ${code}: got ${JSON.stringify(got)} / expected ${JSON.stringify(message)}`];
    });
    expect(mismatches).toEqual([]);
  });

  test("article service codes from /api/article show the English the service sends", () => {
    const pattern = /(?:new ArticleCaptureError|failure)\("([^"]+)", "((?:[^"\\]|\\.)+)"/g;
    const sent = ["src/server/article-fetch.ts", "src/app/api/article/route.ts"]
      .flatMap((file) => [...readFileSync(join(process.cwd(), file), "utf8").matchAll(pattern)]);
    expect(new Set(sent.map(([, code]) => code))).toEqual(new Set(ARTICLE_CAPTURE_CODES));
    for (const [, code, message] of sent) {
      expect(itemErrorMessage(t, new ArticleValidationError(code as never, message))).toBe(message);
    }
  });

  test("file import failures without a validation error", () => {
    expect(fileImportFailureMessage(t, { reason: "storage-full" })).toBe("Browser storage is full. Free some space, then retry this file.");
    expect(fileImportFailureMessage(t, { reason: "failed" })).toBe("Couldn't save this file. Try again.");
    const error = new ImageValidationError("empty", "Image file is empty");
    expect(fileImportFailureMessage(t, { reason: "invalid", error })).toBe("Image file is empty");
  });

  test("untitled items are named as agents read them", () => {
    const titles = createTranslator({ locale: "en", messages: en, namespace: "ItemTitles" }) as unknown as Translations<"ItemTitles">;
    for (const type of ["note", "image", "video", "link", "document"] as const satisfies readonly Item["type"][]) {
      expect(itemTitleText(titles, { untitled: type })).toBe(untitledItemName(type));
    }
    expect(itemTitleText(titles, { text: "Saved" })).toBe("Saved");
  });
});
