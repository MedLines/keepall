import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";
import { DrawerDemo } from "./drawer-demo";

const meta = {
  title: "Design site/DrawerDemo",
  component: DrawerDemo,
  parameters: { layout: "centered" },
  args: { side: "right" },
  argTypes: { side: { control: "inline-radio", options: ["right", "left"] } },
} satisfies Meta<typeof DrawerDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};
export const OpenRight: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button"));
  },
};
export const OpenLeft: Story = { ...OpenRight, args: { side: "left" } };
