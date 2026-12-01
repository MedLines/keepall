import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";
import { MenuDemo, MenuOpenLook } from "./menu-demo";

const meta = {
  title: "Design site/MenuDemo",
  component: MenuDemo,
  parameters: { layout: "centered" },
  args: { trigger: "icon" },
  argTypes: { trigger: { control: "inline-radio", options: ["icon", "text"] } },
} satisfies Meta<typeof MenuDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const IconTrigger: Story = {};
export const TextTrigger: Story = { args: { trigger: "text" } };
export const Open: Story = {
  args: { trigger: "text" },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button"));
  },
};
/** Held open in place, as the design page's anatomy shows it. */
export const OpenLook: Story = { render: () => <div className="w-96"><MenuOpenLook highlight="pin" twoLines /></div> };
