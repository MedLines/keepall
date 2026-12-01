import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CardMetadataExample, HeldTooltip, PaletteExample, UndoExample } from "./tooltip-examples";

const meta = {
  title: "Design site/TooltipExamples",
  component: HeldTooltip,
  args: { place: "expand" },
  argTypes: { place: { control: "inline-radio", options: ["expand", "preview", "collection", "sidebar", "inlineStart"] } },
  decorators: [(Story) => <div className="w-72"><Story /></div>],
} satisfies Meta<typeof HeldTooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Expand: Story = {};
export const Preview: Story = { args: { place: "preview" } };
export const Collection: Story = { args: { place: "collection" } };
export const Sidebar: Story = { args: { place: "sidebar" } };
export const Undo: Story = { render: () => <UndoExample /> };
export const CardMetadata: Story = { render: () => <CardMetadataExample /> };
export const Palette: Story = { render: () => <PaletteExample /> };
