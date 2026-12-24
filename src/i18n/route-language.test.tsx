import { act, render, screen } from "@testing-library/react";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { memo, useState } from "react";
import { expect, test } from "vitest";
import { RouteLanguageProvider } from "./site-language";
import { useTranslations } from "./use-translations";

test("a new address in the same language redraws no translated component", () => {
  let draws = 0;
  let visit: (path: string) => void = () => {};
  const Text = memo(function Text() {
    draws += 1;
    return <p>{useTranslations("ItemPageHeader")("library")}</p>;
  });
  function Route() {
    const [pathname, setPathname] = useState("/");
    visit = setPathname;
    return <PathnameContext value={pathname}><RouteLanguageProvider><Text /></RouteLanguageProvider></PathnameContext>;
  }
  render(<Route />);
  expect(screen.getByText("Library")).toBeVisible();
  const before = draws;
  act(() => visit("/items/one"));
  act(() => visit("/"));
  expect(draws).toBe(before);
});
