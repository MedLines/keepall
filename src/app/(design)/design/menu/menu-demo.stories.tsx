import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";
import { ItemCardDemo } from "./item-card-demo";
import { FolderMenuOpenLook, SaveAsMenuDemo, SaveAsMenuOpenLook } from "./menu-demo";

const meta = {
  title: "Design site/MenuDemo",
  component: ItemCardDemo,
  parameters: { layout: "centered", nextjs: { appDirectory: true, navigation: { pathname: "/design/menu" } } },
} satisfies Meta<typeof ItemCardDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ItemCard: Story = {};
export const ItemCardMenuOpen: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: /^Actions for/ }));
  },
};
export const SaveAs: Story = { render: () => <SaveAsMenuDemo /> };
/** Held open in place, as the design page's anatomy shows them. */
export const FolderMenuOpenLookStory: Story = { name: "Folder menu open look", render: () => <div className="w-96"><FolderMenuOpenLook highlight="delete" /></div> };
export const SaveAsOpenLook: Story = { render: () => <div className="w-96"><SaveAsMenuOpenLook /></div> };
