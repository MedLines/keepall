"use client";

import { createContext, use } from "react";

/**
 * Data for library parts drawn outside the app, such as the design site's sample library screen. Under a
 * fixture the parts read images and document text from here, and leave IndexedDB, global keyboard
 * shortcuts and route prefetching alone.
 */
export type LibraryFixture = {
  /** Image URLs by asset ID, in place of stored image bytes. */
  assetUrls: Readonly<Record<string, string>>;
  /** Text and Markdown document previews by asset ID. */
  documentPreviews: Readonly<Record<string, string>>;
};

export const LibraryFixtureContext = createContext<LibraryFixture | null>(null);

/** The fixture the library parts render from, or null inside the app. */
export function useLibraryFixture(): LibraryFixture | null {
  return use(LibraryFixtureContext);
}
