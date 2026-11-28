import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { expect, test } from "vitest";
import sitemap from "./sitemap";
import { guidesFor } from "./help/content";
import { WEBSITE_ROUTES } from "./website-routes";

const appDir = join(process.cwd(), "src/app");

/** English website paths that have a page.tsx, with [slug] expanded to every help guide. */
function routedWebsitePaths() {
  return WEBSITE_ROUTES.flatMap((route) =>
    readdirSync(join(appDir, route), { recursive: true, encoding: "utf8" })
      .filter((file) => file === "page.tsx" || file.endsWith(`${sep}page.tsx`))
      .map((file) => `/${relative(appDir, join(appDir, route, file)).split(sep).slice(0, -1).join("/")}`)
      .flatMap((path) => path === "/help/[slug]" ? guidesFor("en").map(({ slug }) => `/help/${slug}`) : [path]));
}

test("lists every website page in English and French, with hreflang links", () => {
  const entries = sitemap();
  const paths = routedWebsitePaths();
  expect(entries.map(({ url }) => url).sort()).toEqual(
    paths.flatMap((path) => [`https://www.keepall.app${path}`, `https://www.keepall.app/fr${path}`]).sort(),
  );
  expect(entries).toContainEqual({
    url: "https://www.keepall.app/fr/help/getting-started",
    alternates: { languages: { en: "https://www.keepall.app/help/getting-started", fr: "https://www.keepall.app/fr/help/getting-started" } },
  });
});

test("leaves app routes out", () => {
  const urls = sitemap().map(({ url }) => new URL(url).pathname);
  for (const appRoute of ["/", "/settings", "/trash", "/fr"]) expect(urls).not.toContain(appRoute);
});
