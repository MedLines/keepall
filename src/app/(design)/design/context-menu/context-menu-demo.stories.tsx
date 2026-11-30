import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fireEvent, within } from "storybook/test";
import { ContextMenuDemo } from "./context-menu-demo";

const meta = {
  title: "Design site/ContextMenuDemo",
  component: ContextMenuDemo,
  parameters: { layout: "centered" },
} satisfies Meta<typeof ContextMenuDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};
export const Open: Story = {
  play: async ({ canvasElement }) => {
    fireEvent.contextMenu(within(canvasElement).getByText("Right-click or long-press this card"));
  },
};
