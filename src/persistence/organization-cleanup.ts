/**
 * Runs a tag or collection delete and treats "not found" as done: another tab may have deleted the same rows
 * between this tab's read and its write.
 */
export async function ignoreAlreadyDeleted(deletion: Promise<void>): Promise<void> {
  try {
    await deletion;
  } catch (error) {
    if (error instanceof Error && (error.message === "Tag not found" || error.message === "Collection not found")) return;
    throw error;
  }
}
