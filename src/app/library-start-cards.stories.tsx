import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { LibraryStartCards } from "./library-start-cards";

const meta = {
  title: "Library/LibraryStartCards",
  component: LibraryStartCards,
  args: { onTrySamples: fn() },
} satisfies Meta<typeof LibraryStartCards>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const AddingSamples: Story = { args: { samplesBusy: true } };
