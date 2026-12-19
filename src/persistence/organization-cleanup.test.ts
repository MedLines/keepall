import { expect, test } from "vitest";
import { ignoreAlreadyDeleted } from "./organization-cleanup";

test("a tag or collection another tab already deleted counts as deleted", async () => {
  await expect(ignoreAlreadyDeleted(Promise.reject(new Error("Tag not found")))).resolves.toBeUndefined();
  await expect(ignoreAlreadyDeleted(Promise.reject(new Error("Collection not found")))).resolves.toBeUndefined();
  await expect(ignoreAlreadyDeleted(Promise.reject(new Error("disk full")))).rejects.toThrow("disk full");
});
