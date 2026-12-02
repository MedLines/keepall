import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent } from "storybook/test";
import { CopyIcon, DeleteIcon, EditIcon, MoreIcon, PinIcon } from "@/components/ui/primitives/icons";
import { iconButtonClassName } from "./button";
import { Menu } from "./menu";
import { menuItemClassName } from "./menu-item";

// Menu.Popup brings the shared .ui-menu-popup surface and Menu.Separator the shared hairline;
// the caller adds only width and placement.
const meta = {
  title: "UI/Primitives/Menu",
  parameters: { layout: "centered" },
  render: () => (
    <Menu.Root defaultOpen modal={false}>
      <Menu.Trigger className={iconButtonClassName()} aria-label="Item actions"><MoreIcon /></Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={4} collisionPadding={8} className="z-[60]">
          <Menu.Popup aria-label="Item actions" className="w-56">
            <Menu.Item className={menuItemClassName()}><EditIcon />Edit</Menu.Item>
            <Menu.Item className={menuItemClassName()}><PinIcon />Pin to top</Menu.Item>
            <Menu.Item className={menuItemClassName()}><CopyIcon />Copy link</Menu.Item>
            <Menu.Separator />
            <Menu.Item className={menuItemClassName({ tone: "danger" })}><DeleteIcon />Move to Trash</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  ),
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Arrow keys move the highlight; Enter runs the item. */
export const KeyboardHighlight: Story = {
  play: async () => {
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  },
};
