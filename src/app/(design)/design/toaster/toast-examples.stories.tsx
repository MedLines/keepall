import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";
import { SentToastButton, ToastsHeldOpen, UnusedToastButtons } from "./toast-examples";

const meta = {
  title: "Design site/ToastExamples",
  component: SentToastButton,
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="flex min-h-96 flex-wrap items-start gap-2 p-6"><Story /></div>],
} satisfies Meta<typeof SentToastButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Fires the sent toast. */
export const Sent: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button"));
  },
};

export const Unused: Story = { render: () => <UnusedToastButtons /> };

/** The sent toast held open in place, in a second Toaster with its own id. */
export const HeldOpen: Story = { render: () => <div className="w-full max-w-xl"><ToastsHeldOpen /></div> };
