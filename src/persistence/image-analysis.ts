import { normalizeItem } from "@/domain/item";
import { ImageAnalysisError, validateImageAnalysis, type ImageAnalysis } from "@/domain/image-analysis";
import type { ImageItem } from "@/domain/image";
import { getDb } from "./db";

/** Merge a delayed analysis result into the current row without clobbering edits. */
export async function saveImageAnalysis(itemId: string, result: ImageAnalysis): Promise<ImageItem> {
  const db = getDb();
  return db.transaction("rw", db.items, async () => {
    const row = await db.items.get(itemId);
    if (!row || row.type !== "image" || row.deletedAt !== undefined) throw new ImageAnalysisError("image-not-found", "Image not found");
    const item = normalizeItem(row);
    if (!item.assetIds.includes(result.assetId)) throw new ImageAnalysisError("image-replaced", "This image has been replaced or removed");
    const existing = item.analysis?.find(entry => entry.assetId === result.assetId);
    const analysis = validateImageAnalysis([
      ...(item.analysis ?? []).filter(entry => entry.assetId !== result.assetId),
      { ...existing, ...result },
    ], item.assetIds);
    const updated = { ...item, analysis, updatedAt: Math.max(Date.now(), item.updatedAt + 1) };
    await db.items.put(updated);
    return updated;
  });
}
