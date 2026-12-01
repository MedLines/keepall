import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ColumnsMenu, SmallSelect, SortMenu, SortMenuHeldOpen, TypeFilter } from "./select-examples";

const meta = {
  title: "Design site/SelectExamples",
  component: SortMenu,
  parameters: { layout: "centered" },
} satisfies Meta<typeof SortMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sort: Story = {};
export const Columns: Story = { render: () => <ColumnsMenu /> };
export const Type: Story = { render: () => <TypeFilter /> };
export const HeldOpen: Story = { render: () => <SortMenuHeldOpen /> };
export const Small: Story = { render: () => <SmallSelect /> };
