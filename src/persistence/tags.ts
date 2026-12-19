import {
  buildTag,
  type CreateTagInput,
  type Tag,
} from "@/domain/tag";
import { normalizeItem, type Item } from "@/domain/item";
import { getDb } from "./db";

export async function createTag(input: CreateTagInput): Promise<Tag> {
  return (await ensureTag(input)).tag;
}

/**
 * The tag with this name, created when there is none; `created` says which. `id` names a new tag. When another
 * tab adds the same id first, its tag is returned rather than an error.
 */
export async function ensureTag(input: CreateTagInput, options?: { id?: string }): Promise<{ tag: Tag; created: boolean }> {
  const tag = buildTag(input, options);
  const db = getDb();
  const existing = await db.tags.where("name").equals(tag.name).first();
  if (existing) return { tag: existing, created: false };
  try {
    await db.tags.add(tag);
  } catch (error) {
    const raced = options?.id && error instanceof Error && error.name === "ConstraintError" ? await db.tags.get(options.id) : undefined;
    if (raced) return { tag: raced, created: false };
    throw error;
  }
  return { tag, created: true };
}

/** Resolve import tags inside the caller's item/asset transaction. */
export async function resolveItemTagIds(ids: string[] = [], names: readonly string[] = []): Promise<string[]> {
  const resolved = new Set(ids);
  for (const name of names) resolved.add((await createTag({ name })).id);
  return [...resolved];
}

export async function listTags(): Promise<Tag[]> {
  return getDb().tags.orderBy("name").toArray();
}

/** Deletes the tag row and removes its id from every item in one transaction. */
export async function deleteTag(tagId: string): Promise<void> {
  return deleteTags([tagId]);
}

export async function deleteTags(tagIds: string[]): Promise<void> {
  const ids = [...new Set(tagIds)];
  if (ids.length === 0) return;
  const removed = new Set(ids);
  const db = getDb();

  await db.transaction("rw", db.tags, db.items, async () => {
    const existing = await db.tags.bulkGet(ids);
    if (existing.some(tag => !tag)) throw new Error("Tag not found");
    const items = await db.items.toArray();
    const now = Date.now();
    for (const raw of items) {
      const item = normalizeItem(raw);
      if (!item.tagIds.some(id => removed.has(id))) {
        continue;
      }
      const next: Item = {
        ...item,
        tagIds: item.tagIds.filter(id => !removed.has(id)),
        updatedAt: Math.max(now, item.updatedAt + 1),
      };
      await db.items.put(next);
    }
    await db.tags.bulkDelete(ids);
  });
}
