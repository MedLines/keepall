import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";
import { ToastButtons } from "./toast-examples";

const meta = {
  title: "Design site/ToastButtons",
  component: ToastButtons,
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="flex min-h-96 flex-wrap items-start gap-2 p-6"><Story /></div>],
} satisfies Meta<typeof ToastButtons>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Fires a success toast. */
export const Success: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getAllByRole("button")[1]);
  },
};
