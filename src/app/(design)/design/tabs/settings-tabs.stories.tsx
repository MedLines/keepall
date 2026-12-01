import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SettingsTabs } from "./settings-tabs";

const meta = {
  title: "Design site/SettingsTabs",
  component: SettingsTabs,
  argTypes: { orientation: { control: "inline-radio", options: ["horizontal", "vertical"] } },
} satisfies Meta<typeof SettingsTabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Vertical: Story = {};
export const Horizontal: Story = { args: { orientation: "horizontal" } };
