import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";
import { DrawerDemo, DrawerHeldOpen } from "./drawer-examples";

const open = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  await userEvent.click(within(canvasElement).getByRole("button"));
};

const meta = {
  title: "Design site/DrawerDemo",
  component: DrawerDemo,
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="p-6"><Story /></div>],
} satisfies Meta<typeof DrawerDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};
/** Opened: the real SideDrawer from the right. */
export const Right: Story = { play: open };
export const Left: Story = { args: { side: "left" }, play: open };

/** The real drawer held open in place, as the page's open look. */
export const HeldOpen: StoryObj<typeof DrawerHeldOpen> = { render: () => <div className="max-w-3xl"><DrawerHeldOpen /></div> };
export const HeldOpenCloseDisabled: StoryObj<typeof DrawerHeldOpen> = { render: () => <div className="max-w-sm"><DrawerHeldOpen body={false} description={false} closeDisabled className="h-44" /></div> };
