import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SortMenuDemo, SortMenuOpenLook, TypeFilterDemo } from "./menu-hover-list-demo";

const meta = {
  title: "Design site/MenuHoverListDemo",
  component: SortMenuOpenLook,
  parameters: { layout: "centered" },
  args: { selected: "newest" },
  decorators: [(Story) => <div className="w-96"><Story /></div>],
} satisfies Meta<typeof SortMenuOpenLook>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OpenLook: Story = {};
export const OpenLookOldest: Story = { args: { selected: "oldest" } };
export const SortMenu: Story = { render: () => <SortMenuDemo /> };
export const TypeFilter: Story = { render: () => <TypeFilterDemo /> };
