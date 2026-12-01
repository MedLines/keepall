import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { IntroScene } from "./intro-scene";

const meta = {
  title: "Design site/IntroScene",
  component: IntroScene,
  parameters: { nextjs: { appDirectory: true } },
  // The page's content column, whose padding the scene reaches into at desktop widths.
  decorators: [(Story) => <div className="mx-auto max-w-5xl px-12"><Story /></div>],
} satisfies Meta<typeof IntroScene>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** Below 720px the sidebar folds to its icon rail, and the top bar and grid reflow as the app's do in a narrow window. */
export const Narrow: Story = { decorators: [(Story) => <div className="w-96"><Story /></div>] };
