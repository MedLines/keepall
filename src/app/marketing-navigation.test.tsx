import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { MarketingFooterLinks } from "./marketing-navigation";

test("an English page links to its French, Arabic and Spanish versions and to English pages", () => {
  render(<MarketingFooterLinks lang="en" path="/help/notes" />);
  expect(screen.getByRole("link", { name: "Français" })).toHaveAttribute("href", "/fr/help/notes");
  expect(screen.getByRole("link", { name: "العربية" })).toHaveAttribute("href", "/ar/help/notes");
  expect(screen.getByRole("link", { name: "العربية" })).toHaveAttribute("dir", "rtl");
  expect(screen.getByRole("link", { name: "Español" })).toHaveAttribute("href", "/es/help/notes");
  expect(screen.getByRole("link", { name: "Español" })).not.toHaveAttribute("dir");
  expect(screen.getByRole("link", { name: "Français" })).not.toHaveAttribute("dir");
  expect(screen.getByRole("link", { name: "Help" })).toHaveAttribute("href", "/help");
});

test("a French page links to its English version and to French pages", () => {
  render(<MarketingFooterLinks lang="fr" path="/help/notes" />);
  expect(screen.getByRole("link", { name: "English" })).toHaveAttribute("href", "/help/notes");
  expect(screen.getByRole("link", { name: "English" })).toHaveAttribute("lang", "en");
  expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toContain("/fr/help");
});

test("an Arabic page links to its English, French and Spanish versions and to Arabic pages", () => {
  render(<MarketingFooterLinks lang="ar" path="/help/notes" />);
  expect(screen.getByRole("link", { name: "English" })).toHaveAttribute("href", "/help/notes");
  expect(screen.getByRole("link", { name: "Français" })).toHaveAttribute("href", "/fr/help/notes");
  expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toContain("/ar/help");
});

test("a Spanish page links to its English, French and Arabic versions and to Spanish pages", () => {
  render(<MarketingFooterLinks lang="es" path="/help/notes" />);
  expect(screen.getByRole("link", { name: "English" })).toHaveAttribute("href", "/help/notes");
  expect(screen.getByRole("link", { name: "Français" })).toHaveAttribute("href", "/fr/help/notes");
  expect(screen.getByRole("link", { name: "العربية" })).toHaveAttribute("href", "/ar/help/notes");
  expect(screen.queryByRole("link", { name: "Español" })).toBeNull();
  expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toContain("/es/help");
});
