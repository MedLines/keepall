"use client";

import { useEffect, useState } from "react";
import {
  isLibraryNavigationStale,
  useLibraryNavigationGenerationRef,
} from "./library-navigation";
import { acquireAssetObjectUrl, peekAssetObjectUrl } from "./asset-object-url-cache";
import { useLibraryFixture } from "./library-fixture";

/**
 * Load a local asset Blob and expose a shared object URL for <img src>.
 * Recently unmounted assets stay in a small cache so virtual scrolling does
 * not keep reading IndexedDB and rebuilding the same URL.
 */
export function useAssetObjectUrl(
  assetId: string | null,
  options?: { enabled?: boolean; onUnavailable?: () => void },
): string | null {
  const enabled = options?.enabled !== false;
  const onUnavailable = options?.onUnavailable;
  const navigationGenerationRef = useLibraryNavigationGenerationRef();
  const fixture = useLibraryFixture();
  const [resolved, setResolved] = useState<{
    assetId: string;
    url: string;
  } | null>(() => {
    const url = typeof window !== "undefined" && enabled && assetId ? peekAssetObjectUrl(assetId) : null;
    return url && assetId ? { assetId, url } : null;
  });

  useEffect(() => {
    if (!assetId || !enabled || fixture) {
      return;
    }

    let cancelled = false;
    const capturedGeneration = navigationGenerationRef?.current ?? 0;
    const handle = acquireAssetObjectUrl(assetId);

    void handle.promise.then((url) => {
      if (
        cancelled ||
        (navigationGenerationRef !== null &&
          isLibraryNavigationStale(navigationGenerationRef, capturedGeneration))
      ) {
        return;
      }
      if (!url) { onUnavailable?.(); return; }
      setResolved({ assetId, url });
    });

    return () => {
      cancelled = true;
      handle.release();
    };
  }, [assetId, enabled, fixture, navigationGenerationRef, onUnavailable]);

  if (fixture) return enabled && assetId ? fixture.assetUrls[assetId] ?? null : null;
  return enabled && resolved?.assetId === assetId ? resolved.url : null;
}
