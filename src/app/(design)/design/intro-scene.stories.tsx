import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { IntroScene } from "./intro-scene";

const meta = {
  title: "Design site/IntroScene",
  component: IntroScene,
  decorators: [(Story) => <div className="max-w-5xl"><Story /></div>],
} satisfies Meta<typeof IntroScene>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** The scene narrows by container width: no sidebar, two cards, then one. */
export const Narrow: Story = { decorators: [(Story) => <div className="w-96"><Story /></div>] };
