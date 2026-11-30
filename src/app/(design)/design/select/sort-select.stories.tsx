import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SelectSpecimen, SortSelect } from "./sort-select";

const meta = {
  title: "Design site/SortSelect",
  component: SortSelect,
  parameters: { layout: "centered" },
  argTypes: { size: { control: "inline-radio", options: ["sm", "md", "lg"] } },
} satisfies Meta<typeof SortSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Large: Story = { args: { size: "lg", defaultValue: "title" } };
export const Disabled: Story = { args: { disabled: true } };
/** The real popup held open in the page flow. */
export const Specimen: Story = { render: () => <SelectSpecimen /> };
