import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";
import { ConfirmDialogDemo, ConfirmDialogOpenLook } from "./confirm-dialog-demo";

const meta = {
  title: "Design site/ConfirmDialogDemo",
  component: ConfirmDialogDemo,
  parameters: { layout: "centered" },
  args: { usage: "emptyTrash" },
  argTypes: { usage: { control: "inline-radio", options: ["emptyTrash", "deleteCollection"] } },
} satisfies Meta<typeof ConfirmDialogDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};
export const DeleteCollectionOpen: Story = {
  args: { usage: "deleteCollection" },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button"));
  },
};
/** Held open in place through ConfirmDialog's container. */
export const OpenLookReplaceLibrary: Story = { render: () => <div className="w-160 max-w-full"><ConfirmDialogOpenLook usage="replaceLibrary" state="busy" /></div> };
export const OpenLookEmptyTrashError: Story = { render: () => <div className="w-160 max-w-full"><ConfirmDialogOpenLook usage="emptyTrash" state="error" /></div> };
