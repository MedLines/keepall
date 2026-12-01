import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { ColorRole } from "./colors/color-roles";
import { ThemeStage, TokenCard, TokenGrid } from "./foundation-parts";

// Invented values in the shape readColorRoles returns; the pages read the real ones from tokens.css.
const role = (name: string, lightValue: string, darkValue: string): ColorRole => ({ name, light: lightValue, dark: darkValue, lightValue, darkValue });
const palette = new Map([
  role("bg-canvas", "oklch(0.97 0 0)", "oklch(0.16 0 0)"),
  role("bg-surface", "oklch(1 0 0)", "oklch(0.26 0 0)"),
  role("text-primary", "oklch(0.26 0 0)", "oklch(0.96 0 0)"),
  role("text-secondary", "oklch(0.5 0 0)", "oklch(0.75 0 0)"),
  role("border-control", "oklch(0 0 0 / 0.08)", "oklch(1 0 0 / 0.08)"),
].map((entry) => [entry.name, entry]));
const SAMPLE = { name: "Panel", token: "shadow-panel", light: "Light", dark: "Dark", shadow: "0 3px 12px oklch(0 0 0 / 0.07)", radius: "1.25rem · 20px" };

const meta = {
  title: "Design site/TokenCard",
  component: TokenCard,
  args: { name: SAMPLE.name, token: "rounded-panel", values: [{ value: SAMPLE.radius }], children: null },
  render: (args) => (
    <TokenGrid className="w-80 grid-cols-1">
      <TokenCard {...args}>
        <div className="grid h-32 place-items-center bg-bg-canvas"><span className="size-20 rounded-panel border border-border-edge bg-bg-raised" /></div>
      </TokenCard>
    </TokenGrid>
  ),
} satisfies Meta<typeof TokenCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Radius: Story = {};

/** Both themes side by side on one card, as the shadows page draws them. */
export const ThemeStages: Story = {
  args: { token: SAMPLE.token, values: [{ label: SAMPLE.light, value: SAMPLE.shadow }, { label: SAMPLE.dark, value: SAMPLE.shadow }] },
  render: (args) => (
    <TokenGrid className="w-96 grid-cols-1">
      <TokenCard {...args}>
        <div className="grid grid-cols-2">
          {(["light", "dark"] as const).map((theme) => (
            <ThemeStage key={theme} theme={theme} palette={palette} vars={{ "--specimen-shadow": SAMPLE.shadow }} className="grid h-32 place-items-center p-6">
              <span className="size-full rounded-control-xl bg-(--stage-surface) shadow-(--specimen-shadow)" />
            </ThemeStage>
          ))}
        </div>
      </TokenCard>
    </TokenGrid>
  ),
};
