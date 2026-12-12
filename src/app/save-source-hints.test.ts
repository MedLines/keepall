import { beforeEach, describe, expect, it } from "vitest";
import { markSavedItems, openSaveSourceWindow, readSaveSourceHints } from "./save-source-hints";

const HOUR = 60 * 60 * 1000;

describe("save source hints", () => {
  beforeEach(() => window.localStorage.clear());

  it("keeps id marks and windows across reads", () => {
    markSavedItems(["a"], "extension", 1_000);
    const close = openSaveSourceWindow("import", 2_000);
    expect(readSaveSourceHints(3_000).marks.get("a")).toBe("extension");
    expect(readSaveSourceHints(3_000).windows).toEqual([{ source: "import", start: 2_000, end: null }]);
    close();
    expect(readSaveSourceHints().windows[0].end).not.toBeNull();
  });

  it("ends a window a closed tab left open after an hour", () => {
    openSaveSourceWindow("import", 0);
    expect(readSaveSourceHints(2 * HOUR).windows).toEqual([{ source: "import", start: 0, end: HOUR }]);
  });

  it("drops marks older than a week", () => {
    markSavedItems(["old"], "app", 0);
    markSavedItems(["new"], "app", 8 * 24 * HOUR);
    const marks = readSaveSourceHints().marks;
    expect(marks.has("old")).toBe(false);
    expect(marks.get("new")).toBe("app");
  });
});
