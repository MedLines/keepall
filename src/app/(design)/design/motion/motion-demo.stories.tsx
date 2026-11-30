import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MotionDemo } from "./motion-demo";

const meta = {
  title: "Design site/MotionDemo",
  component: MotionDemo,
  args: { tier: "moderate", playLabel: "Play moderate" },
  decorators: [(Story) => <div className="w-72"><Story /></div>],
} satisfies Meta<typeof MotionDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Fast: Story = { args: { tier: "fast", playLabel: "Play fast" } };
export const Moderate: Story = {};
export const Slow: Story = { args: { tier: "slow", playLabel: "Play slow" } };
