import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { DesignUsage } from "./design-usage";

// Invented sample text, kept out of the JSX like the site's own catalogue text.
const SAMPLE = {
  labels: { title: "When to use", description: "Where this part fits, and what to reach for when it doesn’t.", use: "Use it for", instead: "Use something else" },
  use: "One line of text in a dialog or form.",
  instead: "ScrollTextarea for several lines.",
};

const meta = {
  title: "Design site/DesignUsage",
  component: DesignUsage,
  args: SAMPLE,
} satisfies Meta<typeof DesignUsage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
