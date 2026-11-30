import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SettingsTabs } from "./settings-tabs";

const meta = {
  title: "Design site/SettingsTabs",
  component: SettingsTabs,
  argTypes: { orientation: { control: "inline-radio", options: ["horizontal", "vertical"] } },
} satisfies Meta<typeof SettingsTabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {};
export const Vertical: Story = { args: { orientation: "vertical" } };
export const TextOnly: Story = { args: { icons: false } };
