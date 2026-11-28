/**
 * English text for the website's blog pages: the /blog index and the frame around each article.
 * Article titles, categories, read times and bodies are long-form content in each article's
 * article.tsx and article.fr.tsx (see docs/interface-conventions.md, "Website pages").
 */
export const siteBlogMessages = {
  SiteBlog: {
    metaTitle: "Blog · Keepall",
    metaDescription: "Practical Keepall workflows for design references, browser bookmarks, project research, and searchable screenshots.",
    /** The shorter description shown when the page is shared. */
    shareDescription: "Practical ways to build a personal library you can use again.",
    eyebrow: "Blog",
    title: "Put your saves to use.",
    description: "Save references, organize bookmarks, read project research, and find screenshots by their text or colors.",
    postsLabel: "Workflow articles",
    /** Above each article's title: its category and read time, both from the article. */
    postMeta: "{category} · {readTime}",
    posts: {
      "design-reference-library": {
        summary: "Keep the layout, image, or small detail that caught your attention, along with a note about why it belongs in your project.",
        read: "Read the design workflow",
      },
      "browser-bookmarks": {
        summary: "Import an HTML export, organize one useful folder, and add notes that help you find old links.",
        read: "Read the bookmark workflow",
      },
      "project-research": {
        summary: "Read saved articles, PDFs, and Markdown in one collection, then record the decisions they help you make.",
        read: "Read the research workflow",
      },
      "searchable-screenshots": {
        summary: "Recognize English text, extract a palette, and search for details you remember from an image.",
        read: "Read the screenshot workflow",
      },
    },
    /** Labels drawn over two article thumbnails. */
    researchThumbnail: "Reading & research",
    toolsThumbnail: "Text & color",
    helpTitle: "Looking for a specific step?",
    helpBody: "The <help>Help guides</help> cover saving, importing, collections, search, and backups. Start there when you need to find a control or check how something works.",
  },
  /** The frame around a blog article: its sidebar and table of contents. */
  SiteBlogArticle: {
    navigation: "Article navigation",
    allArticles: "← All articles",
    contents: "In this article",
  },
} as const;
