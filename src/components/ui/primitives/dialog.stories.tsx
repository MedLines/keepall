import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CloseIcon } from "@/components/ui/primitives/icons";
import { buttonClassName, iconButtonClassName } from "./button";
import { Dialog } from "./dialog";
import { ScrollPanel } from "./scroll-panel";

// The raw parts, for a surface ModalDialog and ConfirmDialog don't fit (a wide compare view, a palette).
const meta = {
  title: "UI/Primitives/Dialog",
  parameters: { layout: "fullscreen" },
  render: () => (
    <Dialog.Root defaultOpen>
      <Dialog.Trigger className={buttonClassName()}>Open dialog</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="ui-backdrop fixed inset-0 z-[80]" />
        <Dialog.Viewport className="fixed inset-0 z-[80]">
          <ScrollPanel className="size-full" viewportProps={{ tabIndex: -1 }} contentClassName="grid place-items-center min-h-full p-4">
          <Dialog.Popup className="confirm-dialog-popup ui-popover flex w-full max-w-xl flex-col overflow-hidden p-0 outline-none">
            <div className="flex items-start gap-4 border-b border-border-control px-6 py-5">
              <div className="min-w-0 flex-1">
                <Dialog.Title className="text-xl font-semibold text-text-primary">Compare versions</Dialog.Title>
                <Dialog.Description className="mt-1 text-sm text-text-secondary">Tide pool field notes, saved twice.</Dialog.Description>
              </div>
              <Dialog.Close aria-label="Close" className={iconButtonClassName()}><CloseIcon /></Dialog.Close>
            </div>
            <p className="px-6 py-5 text-sm text-text-primary">Anemones close when the water drops and open again when it returns.</p>
          </Dialog.Popup>
          </ScrollPanel>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  ),
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
