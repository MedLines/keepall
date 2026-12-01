import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";
import { OrganizerDrawerDemo } from "./drawer-examples";

const meta = {
  title: "Design site/OrganizerDrawerDemo",
  component: OrganizerDrawerDemo,
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="p-6"><Story /></div>],
} satisfies Meta<typeof OrganizerDrawerDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};
/** Opened: the real item organizer drawer from the right. */
export const Right: Story = { play: async ({ canvasElement }) => { await userEvent.click(within(canvasElement).getByRole("button")); } };

