import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { iconButtonClassName } from "@/components/ui/primitives/button";
import { DeleteIcon, EditIcon, MoreIcon } from "@/components/ui/primitives/icons";
import { Menu } from "@/components/ui/primitives/menu";
import { menuItemClassName } from "@/components/ui/primitives/menu-item";
import { InlineLayer } from "./inline-layer";

// Invented sample text, kept out of the JSX like the site's own catalogue text.
const SAMPLE = { actions: "Item actions", edit: "Edit", trash: "Move to Trash" };

const noop = () => {};

const meta = {
  title: "Design site/InlineLayer",
  component: InlineLayer,
  args: { className: "h-64 w-80 rounded-panel border border-border-control", children: () => null },
  argTypes: { children: { control: false } },
  render: (args) => (
    <InlineLayer {...args}>
      {(container) => (
        <Menu.Root open onOpenChange={noop} modal={false}>
          <div className="flex justify-end p-4">
            <Menu.Trigger className={iconButtonClassName()} aria-label={SAMPLE.actions}><MoreIcon /></Menu.Trigger>
          </div>
          <Menu.Portal container={container}>
            <Menu.Positioner align="end" sideOffset={4} className="z-[60]">
              <Menu.Popup aria-label={SAMPLE.actions} className="w-56">
                <Menu.Item className={menuItemClassName()}><EditIcon />{SAMPLE.edit}</Menu.Item>
                <Menu.Separator />
                <Menu.Item className={menuItemClassName({ tone: "danger" })}><DeleteIcon />{SAMPLE.trash}</Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      )}
    </InlineLayer>
  ),
} satisfies Meta<typeof InlineLayer>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A real Menu, open in place inside the box. */
export const OpenMenu: Story = {};
