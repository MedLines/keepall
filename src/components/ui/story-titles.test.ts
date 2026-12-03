import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

// The parity check marks every story id under "Design site/" as a gap, so a part in src/components/ui must never
// carry that title: its story titles follow its folder (UI/…), or Foundations/ for the icon catalogues.
test("every story in src/components/ui is titled under UI/ or Foundations/", () => {
  const root = join(process.cwd(), "src/components/ui");
  const stories = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".stories.tsx"));
  expect(stories.length).toBeGreaterThan(0);
  const offenders = stories.flatMap((file) => {
    const title = /\btitle:\s*["'`]([^"'`]+)["'`]/.exec(readFileSync(join(root, file), "utf8"))?.[1];
    return title && /^(UI|Foundations)\//.test(title) ? [] : [`${file}: ${title ?? "no title"}`];
  });
  expect(offenders).toEqual([]);
});
