import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent } from "storybook/test";
import { ContentTooltip, TooltipSpecimen, TooltipToolbar } from "./tooltip-examples";

// A content kind, not interface text; the tooltip text comes from the catalogue.
const SHORTCUT = "shortcut" as const;

const meta = {
  title: "Design site/TooltipExamples",
  component: TooltipSpecimen,
  parameters: { layout: "centered" },
  args: { content: "name" },
  argTypes: { content: { control: "inline-radio", options: ["name", "shortcut", "long"] } },
} satisfies Meta<typeof TooltipSpecimen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Specimen: Story = {};
export const SpecimenLong: Story = { args: { content: "long" } };

/** Focus opens the live tooltip. */
export const SpecimenInlineEnd: Story = { args: { side: "inline-end" } };
export const Shortcut: Story = { render: () => <ContentTooltip content={SHORTCUT} />, play: async () => { await userEvent.tab(); } };
export const Toolbar: Story = { render: () => <TooltipToolbar /> };
