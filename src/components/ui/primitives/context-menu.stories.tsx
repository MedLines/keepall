import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fireEvent, within } from "storybook/test";
import { CopyIcon, DeleteIcon, ExternalLinkIcon } from "@/components/ui/primitives/icons";
import { ContextMenu } from "./context-menu";
import { menuItemClassName } from "./menu-item";

// Right-click (or long-press) the card to open the menu. Popup and Separator are the Menu wrapper's.
const meta = {
  title: "UI/Primitives/ContextMenu",
  parameters: { layout: "centered" },
  render: () => (
    <ContextMenu.Root>
      <ContextMenu.Trigger className="ui-popover grid h-32 w-64 place-items-center text-sm text-text-secondary">
        Right-click this card
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner sideOffset={4} collisionPadding={8} className="z-[60]">
          <ContextMenu.Popup aria-label="Card actions" className="w-56">
            <ContextMenu.LinkItem className={menuItemClassName()} href="https://tidepools.example/" target="_blank" rel="noopener noreferrer"><ExternalLinkIcon />Open in new tab</ContextMenu.LinkItem>
            <ContextMenu.Item className={menuItemClassName()}><CopyIcon />Copy link</ContextMenu.Item>
            <ContextMenu.Separator />
            <ContextMenu.Item className={menuItemClassName({ tone: "danger" })}><DeleteIcon />Move to Trash</ContextMenu.Item>
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  ),
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Open: Story = {
  play: async ({ canvasElement }) => {
    fireEvent.contextMenu(within(canvasElement).getByText("Right-click this card"));
  },
};
