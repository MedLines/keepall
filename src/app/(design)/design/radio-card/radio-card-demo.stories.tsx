import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CollectionDeleteOptionsDemo } from "./radio-card-demo";

const meta = {
  title: "Design site/RadioCardDemo",
  component: CollectionDeleteOptionsDemo,
  parameters: { layout: "centered" },
  decorators: [(Story) => <div className="w-104"><Story /></div>],
} satisfies Meta<typeof CollectionDeleteOptionsDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Busy: Story = { args: { busy: true } };
