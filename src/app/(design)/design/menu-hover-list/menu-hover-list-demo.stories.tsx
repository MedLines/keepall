import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { HoverListSpecimen, ShowSelectDemo, SortSelectDemo } from "./menu-hover-list-demo";

const meta = {
  title: "Design site/MenuHoverListDemo",
  component: HoverListSpecimen,
  parameters: { layout: "centered" },
  args: { highlighted: 0 },
} satisfies Meta<typeof HoverListSpecimen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Specimen: Story = {};
export const SpecimenThirdRow: Story = { args: { highlighted: 2 } };
export const SortSelect: Story = { render: () => <SortSelectDemo /> };
export const ShowSelect: Story = { render: () => <ShowSelectDemo /> };
