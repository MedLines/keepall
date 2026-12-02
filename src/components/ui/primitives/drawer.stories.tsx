import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CloseIcon } from "@/components/ui/primitives/icons";
import { iconButtonClassName } from "./button";
import { Drawer } from "./drawer";

// The raw parts under SideDrawer, which adds the header and close button; prefer SideDrawer.
const meta = {
  title: "UI/Primitives/Drawer",
  parameters: { layout: "fullscreen" },
  render: () => (
    <Drawer.Root defaultOpen swipeDirection="right">
      <Drawer.Portal>
        <Drawer.Backdrop className="ui-backdrop ui-drawer-backdrop fixed inset-0 z-[70]" />
        <Drawer.Viewport className="fixed inset-0 z-[70] flex justify-end overflow-hidden rtl:justify-start">
          <Drawer.Popup data-side="right" className="ui-drawer-popup flex h-dvh w-[min(30rem,100vw)] flex-col overflow-hidden border-s border-border-control bg-bg-canvas text-text-primary shadow-menu outline-none">
            <Drawer.Content className="flex min-h-0 flex-1 flex-col gap-4 p-6">
              <div className="flex items-start justify-between gap-4">
                <Drawer.Title className="text-xl font-semibold">Organize</Drawer.Title>
                <Drawer.Close aria-label="Close" className={iconButtonClassName()}><CloseIcon /></Drawer.Close>
              </div>
              <Drawer.Description className="text-sm text-text-secondary">Swipe right or press Escape to close.</Drawer.Description>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  ),
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
