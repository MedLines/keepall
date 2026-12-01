import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";
import { NoteCompareDemo } from "./dialog-demo";

const meta = {
  title: "Design site/DialogDemo",
  component: NoteCompareDemo,
  parameters: { layout: "centered" },
} satisfies Meta<typeof NoteCompareDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};
export const Open: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button"));
  },
};
