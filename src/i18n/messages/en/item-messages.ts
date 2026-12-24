/**
 * English text for messages that src/domain and src/persistence report as codes or data about
 * items: validation errors, article capture failures, Unsorted review conflicts, untitled item
 * names, image analysis and folder import results. Components map each code to its key here (see src/app/item-error-message.ts).
 */
export const itemDomainMessages = {
  ItemErrors: {
    image: {
      "unsupported-type": "Use a PNG, JPEG, GIF, WebP, or AVIF image",
      empty: "Image file is empty",
      "too-large": "Image must be 20 MiB or smaller",
      "asset-required": "Image asset is required",
      "slide-out-of-range": "Image slide is out of range",
      "last-image": "Delete the item instead of removing its last image",
      "invalid-source": "Source must be an http or https URL",
      "gallery-images-only": "Only images can be saved together. Import other files as separate items.",
    },
    document: {
      "invalid-filename": "Use a valid document filename.",
      "unsupported-type": "Use a .txt, .md, or .pdf file.",
      "pdf-too-large": "PDF files must be 50 MiB or smaller.",
      "text-too-large": "Text and Markdown files must be 10 MiB or smaller.",
      "incomplete-pdf": "This file is not a complete PDF. Choose another file or export it again.",
      "unsupported-encoding": "Use a UTF-8 text file. This file has an unsupported encoding.",
      "binary-data": "This file contains binary data instead of text.",
      "unsupported-import": "Use an image, MP4 or WebM video, .txt, .md, or .pdf file. HTML support is coming later.",
      unavailable: "This document is no longer available.",
      "pdf-unchanged": "The PDF file stays unchanged. Edit its title or personal note instead.",
      "original-missing": "The saved file is missing. Restore it from a backup before editing.",
      "pdf-too-many-pages": "PDFs must have {max, number} pages or fewer.",
      "pdf-too-much-text": "This PDF has too much text to import. Split it into smaller files.",
      "pdf-password": "This PDF needs a password. Add an unlocked copy instead.",
      "pdf-unreadable": "Couldn't read this PDF. Choose another file or export it again.",
      /** The PDF viewer found no saved original to open. */
      "viewer-original-missing": "The saved file is missing. Restore it from a backup.",
    },
    video: {
      "unsupported-type": "Use an MP4 or WebM video",
      empty: "Video file is empty",
      "too-large": "Video must be 100 MiB or smaller",
      "poster-failed": "Couldn't create a video poster",
      "unsupported-format": "This browser cannot play that video format",
      "read-failed": "Couldn't read this video",
      unplayable: "This browser cannot play this video",
      unreadable: "This browser cannot read this video",
    },
    tag: {
      "name-required": "Tag name is required",
    },
    collection: {
      "name-required": "Collection name is required",
      "name-exists": "Collection name already exists",
    },
    article: {
      "invalid-link": "Saved article link is invalid.",
      "invalid-list": "Saved article list is invalid.",
      "invalid-image": "Saved article image is invalid.",
      "invalid-image-source": "Saved article image source is invalid.",
      "invalid-structure": "Saved article structure is invalid or too large.",
      "structure-too-large": "Saved article structure is too large.",
      "unsupported-element": "Saved article element is not supported.",
      "invalid-element": "Saved article element is invalid.",
      "invalid-metadata": "Saved article metadata is invalid.",
      "invalid-date": "Saved article publication date is invalid.",
      "too-many-images": "Too many article images.",
      "invalid-image-data": "Article image data is invalid.",
      "images-too-large": "Article images exceed storage limits.",
      "not-object": "Saved article must be an object.",
      "invalid-content": "Saved article content or metadata is invalid.",
      "invalid-text": "Saved article text is invalid.",
      "link-unavailable": "This link is no longer available.",
      "link-changed": "The link changed while its article was saving. Reopen it and try again.",
      "service-unavailable": "The article service is unavailable. Try again later.",
      /** Any other failure while saving an article in the browser. */
      failed: "Couldn't save this article. Check your connection and storage, then try again.",
    },
    /** Reasons the article service returns as `code` from /api/article. */
    articleCapture: {
      "no-article-login": "No readable article was found. The page may need a login, or its text may load only in a browser.",
      "no-article": "No readable article was found. Open the original page or try again later.",
      "too-long": "This article is too long to save. Save a text document instead.",
      "extract-failed": "Couldn't extract readable text from this page. Open the original or try again later.",
      "empty-response": "The page returned no article text.",
      "page-too-large": "This page is too large to capture.",
      "not-html": "Save article works with HTML pages. Import this file as a document instead.",
      "site-unavailable": "The website couldn't provide this article. It may require a login or be temporarily unavailable.",
      "redirect-missing": "The page redirected without a destination.",
      "too-many-redirects": "The website redirected too many times. Open the original page.",
      timeout: "Article capture timed out. Try again when the website responds.",
      unreachable: "Couldn't reach this article. Check your connection and try again.",
      "cross-origin": "Save articles from Keepall.",
      "invalid-url": "Provide a valid article URL.",
      "blocked-url": "This URL cannot be captured. Use a public website URL without credentials.",
      failed: "Couldn't save this article. Try again later.",
    },
    unsortedReview: {
      "item-unavailable": "This item is no longer available in Unsorted. Skip to the next item.",
      "collection-changed": "This item's collection changed elsewhere. Skip to the next item in Unsorted.",
      "collection-missing": "Collection no longer exists.",
      "tag-missing": "Tag no longer exists.",
      "undo-item-trashed": "This item changed elsewhere. Restore it from Trash before undoing its tag.",
      "undo-item-changed": "This item has changed since the review action. Undo cannot safely change its tag assignment.",
      "undo-tag-changed": "This item's tag assignment changed elsewhere. Undo cannot safely restore the tag.",
      "undo-tag-deleted": "This tag was deleted. Undo cannot restore its assignment.",
      "undo-item-missing": "This item no longer exists. Its review action cannot be undone.",
      "undo-organization-changed": "This item's organization changed elsewhere. Undo would replace that change.",
      "undo-trash-changed": "This item's Trash state changed elsewhere. Undo would replace that change.",
    },
    imageAnalysis: {
      "invalid-analysis": "Invalid image analysis",
      "invalid-asset": "Image analysis needs a unique gallery asset",
      "invalid-palette": "Invalid image palette",
      "invalid-text": "Invalid image text",
      "image-not-found": "Image not found",
      "image-replaced": "This image has been replaced or removed",
      "original-missing": "Original image is missing",
      "too-large": "This image is too large to analyze. Use an image below 32 megapixels.",
      "unsupported-browser": "Image analysis is unavailable in this browser",
      busy: "Another image is being read. Wait for it to finish.",
      "prepare-failed": "Couldn't prepare image",
      timeout: "Text recognition took too long. Try a smaller image.",
      "engine-unavailable": "Couldn't load text recognition. Reconnect to Keepall, then retry.",
      "read-failed": "Couldn't read this image. Check that the recognition engine is available and retry.",
    },
    /** One file in a multi-file import that was not saved. */
    fileImport: {
      "storage-full": "Browser storage is full. Free some space, then retry this file.",
      failed: "Couldn't save this file. Try again.",
    },
  },
  /** What an item with no title of its own is called on cards, lists and dialogs. */
  ItemTitles: {
    untitled: {
      note: "Untitled note",
      image: "Image",
      video: "Video",
      link: "Link",
      document: "Document",
    },
  },
  /** What text recognition is doing, shown above its progress bar. */
  ImageTextProgress: {
    preparing: "Preparing image",
    loading: "Loading recognition engine",
    reading: "Reading text",
  },
  /** The result of importing a folder of images. */
  ImageFolderImportSummary: {
    status: "Images: {added, number} added{reused, plural, =0 {} other {, # already in library}}{skipped, plural, =0 {} other {, # skipped}}.",
    /** The result followed by why files were skipped, for the status line. */
    statusWithDetail: "{status} ({detail})",
    /** The skipped reasons form a list; each entry is one count and the separator joins them. */
    oversize: "{count, number} over 20 MiB",
    unsupported: "{count, number} unsupported type",
    empty: "{count, number} empty",
    unreadable: "{count, number} unreadable",
    detailSeparator: "; ",
  },
} as const;
