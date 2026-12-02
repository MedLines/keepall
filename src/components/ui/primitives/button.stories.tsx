import type { CSSProperties, ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn, userEvent } from "storybook/test";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, CloseIcon, MoreIcon, PlusIcon } from "@/components/ui/primitives/icons";
import { Button, IconButton } from "./button";

const meta = {
  title: "UI/Primitives/Button",
  component: Button,
  args: { children: "Save changes", onClick: fn() },
  argTypes: {
    variant: { control: "inline-radio", options: ["secondary", "primary", "danger", "danger-ghost", "ghost", "overlay"] },
    size: { control: "inline-radio", options: ["xs", "sm", "md", "lg"] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Secondary: Story = { args: { variant: "secondary" } };
export const Primary: Story = { args: { variant: "primary" } };
export const Danger: Story = { args: { variant: "danger", children: "Delete forever" } };
export const DangerGhost: Story = { args: { variant: "danger-ghost", children: "Empty Trash" } };
/** No border or fill at rest; hover and focus take the raised role. For controls flush in a framing surface. */
export const Ghost: Story = { args: { variant: "ghost", children: "Browse all" } };
/** bg-surface at 95% with a backdrop blur and the control hairline, for controls floating over an image. */
export const Overlay: Story = { args: { variant: "overlay", size: "lg", children: "Zoom out" }, render: (args) => <OverPicture><Button {...args} /></OverPicture> };

/** 28px; 10px text side, 8px icon side, 4px gap; 12px text, 14px icon. Picker chips and browse triggers. */
export const SizeExtraSmall: Story = { args: { size: "xs", children: "Recipes" } };

/** 32px; 12px text side, 10px icon side, 6px gap; 14px text. */
export const SizeSmall: Story = { args: { size: "sm" } };
/** 36px; 12px text side, 10px icon side, 6px gap; 14px text. The default. */
export const SizeMedium: Story = { args: { size: "md" } };
/** 44px; 16px text side, 12px icon side, 6px gap; 16px text. */
export const SizeLarge: Story = { args: { size: "lg" } };

/**
 * Every size, text only, with a leading icon and with a trailing icon. The side with the icon is
 * 2px (xs, sm, md) or 4px (lg) less than the text side, and the gap is 4px (xs) or 6px; the icon is 14px (xs),
 * 16px (sm, md) or 18px (lg). The last column is the icon-only square of the same size (none at xs).
 */
export const Sizes: Story = {
  render: (args) => (
    <div className="grid gap-3">
      {(["xs", "sm", "md", "lg"] as const).map(size => (
        <div key={size} className="flex flex-wrap items-center gap-2">
          <Button {...args} size={size}>Save changes</Button>
          <Button {...args} size={size}><PlusIcon /><span>New note</span></Button>
          <Button {...args} size={size}><span>Open guide</span><ArrowRightIcon /></Button>
          {size === "xs" ? <Button {...args} size={size}><CheckIcon /><span>Selected</span></Button> : <IconButton size={size} aria-label="More actions"><MoreIcon /></IconButton>}
        </div>
      ))}
    </div>
  ),
};

/** A stand-in picture built from the item colour roles, so the overlay's blur and contrast read. */
function OverPicture({ children }: { children: ReactNode }) {
  return (
    <div className="relative grid w-fit min-w-80 overflow-hidden rounded-panel">
      <div aria-hidden="true" className="absolute inset-0 grid grid-cols-6">
        <span className="bg-item-note" /><span className="bg-item-link" /><span className="bg-item-image" />
        <span className="bg-item-pdf" /><span className="bg-item-markdown" /><span className="bg-item-video" />
      </div>
      <div className="relative flex flex-wrap items-center gap-2 p-6">{children}</div>
    </div>
  );
}

// The contract a dark media surface sets for ghost controls (video-player.module.css .controls): ink follows
// the surface's foreground, and hover is a tint of it.
const MEDIA_SURFACE = { "--button-ghost-ink": "currentColor", "--button-ghost-hover": "color-mix(in oklch, var(--color-text-on-media) 15%, transparent)" } as CSSProperties;

/** Ghost and overlay at every size, as text buttons and icon squares, on the surfaces they serve. */
export const GhostAndOverlay: Story = {
  render: (args) => (
    <div className="grid gap-6">
      <div className="grid gap-3">
        {(["xs", "sm", "md", "lg"] as const).map(size => (
          <div key={size} className="flex flex-wrap items-center gap-2">
            <Button {...args} size={size} variant="ghost">Undo</Button>
            <Button {...args} size={size} variant="ghost"><PlusIcon /><span>Browse all</span></Button>
            {size === "xs" ? null : <IconButton size={size} variant="ghost" aria-label="Dismiss"><CloseIcon /></IconButton>}
          </div>
        ))}
      </div>
      {/* The inline custom properties stand in for a media surface, as video-player.module.css .controls sets them. */}
      <div className="flex w-fit flex-wrap items-center gap-2 rounded-panel bg-bg-media p-4 text-text-on-media" style={MEDIA_SURFACE}>
        {(["sm", "md", "lg"] as const).map(size => <IconButton key={size} size={size} variant="ghost" aria-label="Previous"><ArrowLeftIcon /></IconButton>)}
        <Button {...args} size="md" variant="ghost">1x</Button>
      </div>
      <OverPicture>
        {(["xs", "sm", "md", "lg"] as const).map(size => <Button key={size} {...args} size={size} variant="overlay">Next</Button>)}
        {(["sm", "md", "lg"] as const).map(size => <IconButton key={size} size={size} variant="overlay" aria-label="Image actions"><MoreIcon /></IconButton>)}
      </OverPicture>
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
      <Button {...args} variant="ghost" />
      <Button {...args} variant="overlay" />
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
      <Button {...args} variant="ghost" />
      <Button {...args} variant="overlay" />
    </div>
  ),
};

export const AllVariantsAndSizes: Story = {
  render: (args) => (
    <div className="grid gap-3">
      {(["xs", "sm", "md", "lg"] as const).map(size => (
        <div key={size} className="flex gap-2">
          <Button {...args} size={size} variant="secondary" />
          <Button {...args} size={size} variant="primary" />
          <Button {...args} size={size} variant="danger" />
          <Button {...args} size={size} variant="danger-ghost" />
          <Button {...args} size={size} variant="ghost" />
          <Button {...args} size={size} variant="overlay" />
        </div>
      ))}
    </div>
  ),
};
