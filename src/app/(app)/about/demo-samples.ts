/**
 * The sample library data the /about demos show: titles, notes, an article and search texts. One module per
 * language, typed alike (French in demo-samples.fr.ts), mapped in ./content.ts. Interface text around the
 * samples lives in src/i18n/messages/en/site-about.ts. File names and URLs are part of a sample, so a
 * translation may rename them.
 */
export type AboutDemoSamples = {
  /** The saves an agent gathers into a new collection, by sample id. */
  agentSuggestions: Record<"article" | "notes" | "pdf", { title: string; kind: string; alt: string }>;
  /** The saved article in the reading demo; its title is also the agent's article suggestion. */
  article: { title: string; summary: string; paragraph: string };
  /** The Markdown note in the notes demo. */
  note: string;
  /** Files leaving the folder in the import demo, by extension. */
  importFiles: Record<"PDF" | "MD" | "JPG", string>;
  preview: {
    image: { title: string; alt: string };
    note: { title: string; content: string };
    books: { description: string; alt: string };
    architecture: { title: string; alt: string };
    ideas: { description: string; alt: string };
  };
  search: {
    /** The search the demo opens with; it should match all three samples. */
    query: string;
    /** Example searches; the first two are named by AboutSearchDemo.noMatches. */
    suggestions: readonly string[];
    project: { title: string; content: string };
    layout: { title: string; sourceFileName: string; noteContent: string; text: string };
    colors: { title: string; sourceFileName: string; noteContent: string; text: string };
  };
};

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
