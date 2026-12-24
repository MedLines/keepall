import { render } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { AppAnalytics } from "./app-analytics";

const page = vi.hoisted(() => ({ pathname: "/" }));
const analytics = vi.hoisted(() => vi.fn((props: object) => (void props, null)));
vi.mock("next/navigation", () => ({ usePathname: () => page.pathname }));
vi.mock("@vercel/analytics/next", () => ({ Analytics: analytics }));

test("items opened over the library count as one route, and other pages keep their own", () => {
  const { rerender } = render(<AppAnalytics />);
  expect(analytics.mock.lastCall?.[0]).toEqual({});
  page.pathname = "/items/0c6f5f5e-0000-4000-8000-000000000000";
  rerender(<AppAnalytics />);
  expect(analytics.mock.lastCall?.[0]).toEqual({ route: "/items/[id]" });
});
