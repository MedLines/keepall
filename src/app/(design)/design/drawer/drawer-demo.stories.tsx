import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";
import { DrawerDemo, DrawerOpenLook } from "./drawer-demo";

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
/** Held open in place, filling the box instead of the window. */
export const OpenLook: Story = { render: (args) => <div className="w-160 max-w-full"><DrawerOpenLook side={args.side} /></div> };
