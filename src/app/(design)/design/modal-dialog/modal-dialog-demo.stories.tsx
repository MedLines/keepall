import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";
import { ModalDialogDemo, ModalDialogOpenLook } from "./modal-dialog-demo";

const meta = {
  title: "Design site/ModalDialogDemo",
  component: ModalDialogDemo,
  parameters: { layout: "centered" },
  args: { kind: "compact" },
  argTypes: { kind: { control: "inline-radio", options: ["compact", "editor", "saving", "footerOnly"] } },
} satisfies Meta<typeof ModalDialogDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};
export const CompactOpen: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button"));
  },
};
export const EditorOpen: Story = { ...CompactOpen, args: { kind: "editor" } };
export const SavingOpen: Story = { ...CompactOpen, args: { kind: "saving" } };
/** Held open in place through ModalDialog's container. */
export const OpenLook: Story = { render: (args) => <div className="w-200 max-w-full"><ModalDialogOpenLook kind={args.kind} /></div> };
