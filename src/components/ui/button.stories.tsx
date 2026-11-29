import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn, userEvent } from "storybook/test";
import { ArrowRightIcon, MoreIcon, PlusIcon } from "@/app/shell-icons";
import { Button, IconButton } from "./button";

const meta = {
  title: "UI/Button",
  component: Button,
  args: { children: "Save changes", onClick: fn() },
  argTypes: {
    variant: { control: "inline-radio", options: ["secondary", "primary", "danger", "danger-ghost"] },
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Secondary: Story = { args: { variant: "secondary" } };
export const Primary: Story = { args: { variant: "primary" } };
export const Danger: Story = { args: { variant: "danger", children: "Delete forever" } };
export const DangerGhost: Story = { args: { variant: "danger-ghost", children: "Empty Trash" } };

/** 32px, 12px sides, 12px text. */
export const SizeSmall: Story = { args: { size: "sm" } };
/** 40px, 16px sides, 14px text. The default. */
export const SizeMedium: Story = { args: { size: "md" } };
/** 44px, 16px sides, 14px text. */
export const SizeLarge: Story = { args: { size: "lg" } };

/**
 * Every size, text only, with a leading icon and with a trailing icon. The side with the icon and
 * the gap beside it are 4px less than the text side; the icon is 16px. The last column is the
 * icon-only square of the same size.
 */
export const Sizes: Story = {
  render: (args) => (
    <div className="grid gap-3">
      {(["sm", "md", "lg"] as const).map(size => (
        <div key={size} className="flex flex-wrap items-center gap-2">
          <Button {...args} size={size}>Save changes</Button>
          <Button {...args} size={size}><PlusIcon /><span>New note</span></Button>
          <Button {...args} size={size}><span>Open guide</span><ArrowRightIcon /></Button>
          <IconButton size={size} aria-label="More actions"><MoreIcon /></IconButton>
        </div>
      ))}
    </div>
  ),
};

export const Hover: Story = {
  render: (args) => (
    <div className="flex gap-2">
      <Button {...args} variant="secondary" />
      <Button {...args} variant="primary" />
      <Button {...args} variant="danger" />
      <Button {...args} variant="danger-ghost" />
    </div>
  ),
  parameters: { pseudo: { hover: true } },
};

export const Focus: Story = {
  play: async () => {
    await userEvent.tab();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => (
    <div className="flex gap-2">
      <Button {...args} variant="secondary" />
      <Button {...args} variant="primary" />
      <Button {...args} variant="danger" />
      <Button {...args} variant="danger-ghost" />
    </div>
  ),
};

export const AllVariantsAndSizes: Story = {
  render: (args) => (
    <div className="grid gap-3">
      {(["sm", "md", "lg"] as const).map(size => (
        <div key={size} className="flex gap-2">
          <Button {...args} size={size} variant="secondary" />
          <Button {...args} size={size} variant="primary" />
          <Button {...args} size={size} variant="danger" />
          <Button {...args} size={size} variant="danger-ghost" />
        </div>
      ))}
    </div>
  ),
};
