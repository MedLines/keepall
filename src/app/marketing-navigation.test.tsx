import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { MarketingFooterLinks } from "./marketing-navigation";

test("an English page links to its French version and to English pages", () => {
  render(<MarketingFooterLinks lang="en" path="/help/notes" />);
  expect(screen.getByRole("link", { name: "Français" })).toHaveAttribute("href", "/fr/help/notes");
  expect(screen.getByRole("link", { name: "Help" })).toHaveAttribute("href", "/help");
});

test("a French page links to its English version and to French pages", () => {
  render(<MarketingFooterLinks lang="fr" path="/help/notes" />);
  expect(screen.getByRole("link", { name: "English" })).toHaveAttribute("href", "/help/notes");
  expect(screen.getByRole("link", { name: "English" })).toHaveAttribute("lang", "en");
  expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toContain("/fr/help");
});
