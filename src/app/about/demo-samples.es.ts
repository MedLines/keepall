import type { AboutDemoSamples } from "./demo-samples";

/**
 * Spanish samples for ./demo-samples.ts, key for key. Starts as an English copy for translators to replace.
 */
export const demoSamples: AboutDemoSamples = {
  agentSuggestions: {
    article: { title: "A little room to think", kind: "Saved article", alt: "Sunlight falling across a chair and books by the window" },
    notes: { title: "Reading notes", kind: "Image", alt: "Handwritten reading notes" },
    pdf: { title: "field-notes.pdf", kind: "PDF", alt: "First page of a field notes PDF" },
  },
  article: {
    title: "A little room to think",
    summary: "A book by the window. Time to think.",
    paragraph: "A book by the window. A quiet afternoon. Sometimes, a little space is all you need.",
  },
  note: "# A slower Sunday\n\nBring a **favorite book**.\n\nLeave the afternoon open.",
  importFiles: { PDF: "Field notes", MD: "Reading list", JPG: "Coast" },
  preview: {
    image: { title: "Coastal evening", alt: "A quiet coastline at dusk" },
    note: { title: "a-little-pause.md", content: "# A little pause\n\nA book by the window.\n\nLeave the afternoon open." },
    books: { description: "A shelf of free ebooks for your next quiet afternoon.", alt: "Books and a chair beside a sunlit window" },
    architecture: { title: "Lines & light", alt: "An architectural study in light and shadow" },
    ideas: { description: "Collect references and follow a thread of ideas.", alt: "A canvas of connected ideas" },
  },
  search: {
    query: "project",
    suggestions: ["layout", "colors", "notes"],
    project: { title: "Website project", content: "Collect layout references. Compare colors and type. Keep notes beside each reference." },
    layout: { title: "Layout reference", sourceFileName: "layout-reference.pdf", noteContent: "A reference for the website project.", text: "Use a clear reading order. Give images space, and keep text inside the layout margins." },
    colors: { title: "Colors to try", sourceFileName: "project-colors.txt", noteContent: "Colors for the website project.", text: "Warm paper, charcoal, and a quiet rose accent. Check text colors on the background where they appear." },
  },
};
