import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";
import { ConfirmDialogDemo, ConfirmDialogOpenLook } from "./confirm-dialog-demo";

const meta = {
  title: "Design site/ConfirmDialogDemo",
  component: ConfirmDialogDemo,
  parameters: { layout: "centered" },
  args: { kind: "delete" },
  argTypes: { kind: { control: "inline-radio", options: ["delete", "trash", "fails", "busy", "busyCancel", "error"] } },
} satisfies Meta<typeof ConfirmDialogDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};
export const OpenWithDetails: Story = {
  args: { kind: "trash" },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button"));
  },
};
export const OpenWithError: Story = { ...OpenWithDetails, args: { kind: "error" } };
/** Held open in place through ConfirmDialog's container. */
export const OpenLook: Story = { render: () => <div className="w-160 max-w-full"><ConfirmDialogOpenLook kind="busyCancel" /></div> };
