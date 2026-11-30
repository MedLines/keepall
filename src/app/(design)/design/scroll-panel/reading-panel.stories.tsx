import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ReadingPanel } from "./reading-panel";

const meta = {
  title: "Design site/ReadingPanel",
  component: ReadingPanel,
} satisfies Meta<typeof ReadingPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
