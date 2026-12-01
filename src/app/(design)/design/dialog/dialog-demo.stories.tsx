import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";
import { CompareDialogDemo, CompareDialogOpenLook, NestedDialogDemo } from "./dialog-demo";

const meta = {
  title: "Design site/DialogDemo",
  component: CompareDialogDemo,
  parameters: { layout: "centered" },
} satisfies Meta<typeof CompareDialogDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};
export const CompareOpen: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button"));
  },
};
/** The second dialog opens over the first, one layer up. */
export const Nested: Story = {
  render: () => <NestedDialogDemo />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button"));
    await userEvent.click(await within(canvasElement.ownerDocument.body).findByRole("button", { name: "Show files" }));
  },
};
/** Held open in place: the same parts, not modal, inside the box. */
export const OpenLook: Story = { render: () => <div className="w-200 max-w-full"><CompareDialogOpenLook /></div> };
