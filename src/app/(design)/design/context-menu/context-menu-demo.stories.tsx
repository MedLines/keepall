import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fireEvent, within } from "storybook/test";
import { LogoMenuDemo } from "./context-menu-demo";

const meta = {
  title: "Design site/ContextMenuDemo",
  component: LogoMenuDemo,
  parameters: { layout: "centered", nextjs: { appDirectory: true, navigation: { pathname: "/design/context-menu" } } },
} satisfies Meta<typeof LogoMenuDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};
export const Open: Story = {
  play: async ({ canvasElement }) => {
    fireEvent.contextMenu(within(canvasElement).getByText("keepall"));
  },
};
