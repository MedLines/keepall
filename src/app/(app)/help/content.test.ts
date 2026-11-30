import { describe, expect, it } from "vitest";
import { SITE_LANGUAGES } from "../../website-routes";
import { guidesFor } from "./content";
import type { Guide } from "./guides";

/** What a translation must keep: guides, section anchors, step and paragraph counts, visuals, and site links. */
function shape(guides: Guide[]) {
  return guides.map(({ slug, sections, action }) => ({
    slug,
    action: action?.href,
    sections: sections.map((section) => ({
      id: section.id,
      paragraphs: section.paragraphs.length,
      steps: section.steps?.length ?? 0,
      note: section.note !== undefined,
      visual: section.visual && { ...section.visual, alt: undefined, caption: undefined },
      images: section.images?.map(({ src, width, height }) => ({ src, width, height })),
      // External help pages may point to the language's own version; site and app links must match.
      links: section.links?.map(({ href }) => (href.startsWith("/") ? href : "external")),
    })),
  }));
}

describe("help guides", () => {
  it.each(SITE_LANGUAGES.filter((lang) => lang !== "en"))("%s keeps the English structure", (lang) => {
    expect(shape(guidesFor(lang))).toEqual(shape(guidesFor("en")));
  });

  it("French uses the typographic apostrophe", () => {
    const text = guidesFor("fr").flatMap((guide) => [
      guide.title, guide.summary, guide.category, guide.minutes, guide.action?.label ?? "",
      ...guide.sections.flatMap((section) => [
        section.title, ...section.paragraphs, ...(section.steps ?? []), section.note ?? "",
        ...(section.links ?? []).map((link) => link.label),
        ...(section.images ?? []).flatMap((image) => [image.alt, image.caption]),
        ...(section.visual && "caption" in section.visual ? [section.visual.caption] : []),
      ]),
    ]);
    expect(text.filter((line) => line.includes("'"))).toEqual([]);
  });
});
