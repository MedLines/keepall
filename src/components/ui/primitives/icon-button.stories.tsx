import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn, userEvent } from "storybook/test";
import { CloseIcon, DeleteIcon, MoreIcon } from "@/components/ui/primitives/icons";
import { IconButton } from "./button";

const meta = {
  title: "UI/Primitives/IconButton",
  component: IconButton,
  args: { "aria-label": "More actions", children: <MoreIcon />, onClick: fn() },
  argTypes: {
    variant: { control: "inline-radio", options: ["secondary", "primary", "danger", "danger-ghost", "ghost", "overlay"] },
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
    children: { control: false },
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Secondary: Story = { args: { variant: "secondary" } };
export const Primary: Story = { args: { variant: "primary" } };
export const Danger: Story = { args: { variant: "danger", "aria-label": "Delete", children: <DeleteIcon /> } };
export const DangerGhost: Story = { args: { variant: "danger-ghost", "aria-label": "Delete", children: <DeleteIcon /> } };
/** Borderless close and dismiss squares in a framing surface (top-bar notice, storage banner, sidebar). */
export const Ghost: Story = { args: { variant: "ghost", size: "sm", "aria-label": "Dismiss", children: <CloseIcon /> } };
/** Controls over an image: bg-surface at 95% with a backdrop blur and the control hairline. */
export const Overlay: Story = { args: { variant: "overlay", size: "lg" } };

export const SizeSmall: Story = { args: { size: "sm" } };
/** 36px, the dialog close button. */
export const SizeMedium: Story = { args: { size: "md", "aria-label": "Close", children: <CloseIcon /> } };
/** 44px, the library top bar. */
export const SizeLarge: Story = { args: { size: "lg" } };

export const Hover: Story = {
  render: (args) => (
    <div className="flex gap-2">
      <IconButton {...args} variant="secondary" />
      <IconButton {...args} variant="primary" />
      <IconButton {...args} variant="danger" />
      <IconButton {...args} variant="danger-ghost" />
      <IconButton {...args} variant="ghost" />
      <IconButton {...args} variant="overlay" />
    </div>
  ),
  parameters: { pseudo: { hover: true } },
};

export const Focus: Story = {
  play: async () => {
    await userEvent.tab();
  },
};

export const Disabled: Story = { args: { disabled: true } };

export const AllSizes: Story = {
  render: (args) => (
    <div className="flex items-center gap-2">
      <IconButton {...args} size="sm" />
      <IconButton {...args} size="md" />
      <IconButton {...args} size="lg" />
    </div>
  ),
};

/** Every size of the ghost and overlay variants. */
export const GhostAndOverlaySizes: Story = {
  render: (args) => (
    <div className="grid gap-2">
      {(["ghost", "overlay"] as const).map(variant => (
        <div key={variant} className="flex items-center gap-2">
          <IconButton {...args} variant={variant} size="sm" />
          <IconButton {...args} variant={variant} size="md" />
          <IconButton {...args} variant={variant} size="lg" />
        </div>
      ))}
    </div>
  ),
};
