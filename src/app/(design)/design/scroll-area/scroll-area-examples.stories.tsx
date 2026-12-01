import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { BothDirections, NotePreview, ReviewChoices } from "./scroll-area-examples";

const meta = {
  title: "Design site/ScrollAreaExamples",
  component: NotePreview,
} satisfies Meta<typeof NotePreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Preview: Story = {};
export const ShortNote: Story = { args: { short: true } };
export const Review: Story = { render: () => <ReviewChoices /> };
export const Both: Story = { render: () => <BothDirections /> };
