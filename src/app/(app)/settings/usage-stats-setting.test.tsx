import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { UsageStatsSetting } from "./usage-stats-setting";

const configured = vi.hoisted(() => ({ value: true }));
vi.mock("../../product-analytics", async (importActual) => ({
  ...await importActual<typeof import("../../product-analytics")>(),
  productAnalyticsConfigured: () => configured.value,
}));

vi.mock("@/persistence/analytics-items", () => ({
  countActiveItems: vi.fn(async () => 0),
  listAgentCreatedItemIds: vi.fn(async () => []),
  listItemsCreatedAfter: vi.fn(async () => []),
  readLibrarySummary: vi.fn(),
}));

function renderSetting(withKey = true) {
  configured.value = withKey;
  return render(<UsageStatsSetting />);
}

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  Reflect.deleteProperty(navigator, "doNotTrack");
});

test("switches usage stats off and on for this browser", () => {
  renderSetting();
  const on = screen.getByRole("button", { name: "On" });
  const off = screen.getByRole("button", { name: "Off" });
  expect(screen.getByRole("region", { name: "Share anonymous usage stats" })).toBeInTheDocument();
  expect(on).toHaveAttribute("aria-pressed", "true");

  fireEvent.click(off);
  expect(window.localStorage.getItem("keepall:analytics-off")).toBe("1");
  expect(off).toHaveAttribute("aria-pressed", "true");

  fireEvent.click(on);
  expect(window.localStorage.getItem("keepall:analytics-off")).toBeNull();
  expect(on).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("link", { name: "What is shared" })).toHaveAttribute("href", "/privacy#hosting");
});

test("shows the switch off and locked while Do Not Track is on", () => {
  Object.defineProperty(navigator, "doNotTrack", { value: "1", configurable: true });
  renderSetting();
  expect(screen.getByRole("button", { name: "Off" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "On" })).toBeDisabled();
  expect(screen.getByText("Your browser's Do Not Track or Global Privacy Control setting keeps this off.")).toBeInTheDocument();
});

test("is hidden in a build without a PostHog key", () => {
  renderSetting(false);
  expect(screen.queryByRole("region", { name: "Share anonymous usage stats" })).not.toBeInTheDocument();
});
