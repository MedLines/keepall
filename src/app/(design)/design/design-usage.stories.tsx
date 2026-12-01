import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { DesignUsage } from "./design-usage";

const meta = {
  title: "Design site/DesignUsage",
  component: DesignUsage,
  args: {
    useLabel: "Use it for",
    use: "A destructive yes-or-no question: deleting an item, emptying Trash.",
    insteadLabel: "Use instead",
    instead: "ModalDialog for anything that is not destructive.",
  },
  decorators: [(Story) => <div className="max-w-3xl"><Story /></div>],
} satisfies Meta<typeof DesignUsage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
