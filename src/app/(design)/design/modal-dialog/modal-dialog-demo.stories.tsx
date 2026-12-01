import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";
import { ModalDialogDemo, ModalDialogOpenLook } from "./modal-dialog-demo";

const meta = {
  title: "Design site/ModalDialogDemo",
  component: ModalDialogDemo,
  parameters: { layout: "centered" },
  args: { usage: "linkConflict" },
  argTypes: { usage: { control: "inline-radio", options: ["editNote", "linkConflict", "importProgress"] } },
} satisfies Meta<typeof ModalDialogDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};
export const Open: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button"));
  },
};
/** Held open in place through the InlineLayer's dialog container. */
export const OpenLook: Story = { render: (args) => <div className="w-200 max-w-full"><ModalDialogOpenLook usage={args.usage} /></div> };
