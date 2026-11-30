import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SegmentedExample } from "./segmented-example";

const meta = {
  title: "Design site/SegmentedExample",
  component: SegmentedExample,
  args: { kind: "format", className: "w-60" },
  argTypes: { kind: { control: "inline-radio", options: ["layout", "format", "mode"] } },
} satisfies Meta<typeof SegmentedExample>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Format: Story = {};
export const Layout: Story = { args: { kind: "layout", className: undefined } };
export const ModeEndSelected: Story = { args: { kind: "mode", end: true } };
export const Disabled: Story = { args: { disabled: true } };
