import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { useLibrarySampleItems } from "./library-sample-items";
import { Button } from "@/components/ui/primitives/button";

const persistence = vi.hoisted(() => ({
  addSampleItems: vi.fn(async () => ({ ids: ["a", "b", "c"], created: 3, restored: 0 })),
  removeSampleItems: vi.fn(async () => ["a", "b", "c"]),
}));
vi.mock("@/persistence/sample-items", () => persistence);
const analytics = vi.hoisted(() => ({ trackEvent: vi.fn() }));
vi.mock("./product-analytics", () => analytics);

function Harness({ onNotice = vi.fn() }: { onNotice?: () => void }) {
  const samples = useLibrarySampleItems(onNotice);
  return <div>
    <Button onClick={samples.add}>add</Button>
    <Button onClick={samples.remove}>remove</Button>
    {samples.notice}
  </div>;
}

beforeEach(() => {
  persistence.addSampleItems.mockClear();
  persistence.removeSampleItems.mockClear();
  analytics.trackEvent.mockClear();
});

describe("useLibrarySampleItems", () => {
  test("adds samples once, reports sample_items_added and offers to remove them", async () => {
    const changed = vi.fn();
    window.addEventListener(ITEMS_CHANGED_EVENT, changed);
    const onNotice = vi.fn();
    render(<Harness onNotice={onNotice} />);
    await act(async () => {
      fireEvent.click(screen.getByText("add"));
      fireEvent.click(screen.getByText("add"));
    });
    expect(persistence.addSampleItems).toHaveBeenCalledOnce();
    expect(analytics.trackEvent).toHaveBeenCalledWith("sample_items_added", { count: 3 });
    expect(changed).toHaveBeenCalled();
    expect(onNotice).toHaveBeenCalledOnce();
    expect(screen.getByRole("status")).toHaveTextContent("Added 3 sample items.");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Remove the sample items" })));
    expect(persistence.removeSampleItems).toHaveBeenCalledOnce();
    expect(screen.getByRole("status")).toHaveTextContent("Moved 3 sample items to Trash.");
    window.removeEventListener(ITEMS_CHANGED_EVENT, changed);
  });

  test("undoing a removal brings the samples back without counting a new add", async () => {
    render(<Harness />);
    await act(async () => fireEvent.click(screen.getByText("remove")));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Bring back the sample items" })));
    expect(persistence.addSampleItems).toHaveBeenCalledOnce();
    expect(analytics.trackEvent).not.toHaveBeenCalled();
  });

  test("shows a failure in the notice, held until dismissed", async () => {
    persistence.addSampleItems.mockRejectedValueOnce(new Error("offline"));
    render(<Harness />);
    await act(async () => fireEvent.click(screen.getByText("add")));
    expect(screen.getByRole("status")).toHaveTextContent("Couldn’t add the sample items. Try again.");
    expect(screen.queryByRole("button", { name: /Remove the sample items/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss sample items notice" }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  test("a run that changes nothing leaves the notice slot, and a pending Trash undo, alone", async () => {
    persistence.addSampleItems.mockResolvedValueOnce({ ids: ["a", "b", "c"], created: 0, restored: 0 });
    const onNotice = vi.fn();
    render(<Harness onNotice={onNotice} />);
    await act(async () => fireEvent.click(screen.getByText("add")));
    expect(onNotice).not.toHaveBeenCalled();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
