import { render } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { LibraryEmptyState } from "./library-empty-state";

const analytics = vi.hoisted(() => ({ trackEvent: vi.fn() }));
vi.mock("./product-analytics", () => analytics);

test("the first-save prompt counts as viewed once per page session, even when the library empties again", () => {
  const first = render(<LibraryEmptyState kind="first-save" message="No items yet." onClearFilters={vi.fn()} />);
  first.unmount();
  // Samples removed or an import undone: the empty library shows again in the same session.
  render(<LibraryEmptyState kind="first-save" message="No items yet." onClearFilters={vi.fn()} />);
  expect(analytics.trackEvent.mock.calls.filter(([name]) => name === "first_save_prompt_viewed")).toHaveLength(1);
});
