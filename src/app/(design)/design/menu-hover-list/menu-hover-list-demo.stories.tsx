import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ControlSelectDemo, HoverListOpenLook, SortSelectDemo } from "./menu-hover-list-demo";

const meta = {
  title: "Design site/MenuHoverListDemo",
  component: HoverListOpenLook,
  parameters: { layout: "centered" },
  args: { selected: "newest" },
} satisfies Meta<typeof HoverListOpenLook>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OpenLook: Story = {};
export const OpenLookThirdRow: Story = { args: { selected: "title" } };
export const SortSelect: Story = { render: () => <SortSelectDemo /> };
export const ControlSelect: Story = { render: () => <ControlSelectDemo /> };
