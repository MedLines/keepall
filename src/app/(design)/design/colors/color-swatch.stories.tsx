import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { ColorRole } from "./color-roles";
import { ColorSwatch } from "./color-swatch";

// Invented values in the shape readColorRoles returns; the page reads the real ones from tokens.css.
const role = (name: string, lightValue: string, darkValue: string, light = lightValue, dark = darkValue): ColorRole => ({ name, light, dark, lightValue, darkValue });
const palette = new Map([
  role("bg-canvas", "var(--neutral-50)", "var(--neutral-975)", "neutral-50", "neutral-975"),
  role("bg-surface", "var(--white)", "var(--neutral-850)", "white", "neutral-850"),
  role("border-control", "oklch(0 0 0 / 0.078)", "oklch(1 0 0 / 0.078)"),
  role("bg-raised", "var(--neutral-150)", "var(--neutral-750)", "neutral-150", "neutral-750"),
  role("text-primary", "var(--neutral-800)", "var(--paper)", "neutral-800", "paper"),
  role("border-focus", "oklch(0.52 0 0)", "oklch(0.6 0 0)"),
].map((entry) => [entry.name, entry]));

const meta = {
  title: "Design site/ColorSwatch",
  component: ColorSwatch,
  args: { role: palette.get("bg-raised")!, name: "Raised", palette, labels: { light: "Light", dark: "Dark", sample: "Aa" } },
  decorators: [(Story) => <ul className="w-72"><Story /></ul>],
} satisfies Meta<typeof ColorSwatch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Fill: Story = {};
export const Text: Story = { args: { role: palette.get("text-primary")!, name: "Primary text" } };
export const Border: Story = { args: { role: palette.get("border-focus")!, name: "Focus ring" } };
