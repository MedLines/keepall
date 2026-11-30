import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@/components/ui/button";
import { CopyIcon, DeleteIcon, EditIcon } from "@/components/ui/icons";
import { DialogSpecimen, DrawerSpecimen, MenuSpecimen, OverlayStage } from "./overlay-specimens";

// Invented sample text, kept out of the JSX like the site's own catalogue text.
const SAMPLE = {
  title: "Delete “Field notes on tide pools”?",
  description: "This removes the note from this device.",
  close: "Close",
  cancel: "Cancel",
  confirm: "Delete forever",
  save: "Save",
  body: "Anemones close when the water drops.",
  error: "Couldn’t delete the note. Try again.",
  edit: "Edit",
  copy: "Copy link",
  trash: "Move to Trash",
  drawerTitle: "Organize",
  drawerDescription: "Swipe toward the edge or press Escape to close.",
};

const meta = {
  title: "Design site/OverlaySpecimens",
  component: DialogSpecimen,
  args: {
    layout: "confirm", title: SAMPLE.title, description: SAMPLE.description, closeLabel: SAMPLE.close, className: "max-w-112",
    actions: <><Button tabIndex={-1}>{SAMPLE.cancel}</Button><Button variant="danger" tabIndex={-1}>{SAMPLE.confirm}</Button></>,
  },
  decorators: [(Story) => <div className="w-160 max-w-full"><Story /></div>],
} satisfies Meta<typeof DialogSpecimen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ConfirmLayout: Story = {};
export const ConfirmError: Story = { args: { error: SAMPLE.error } };
export const ModalLayout: Story = {
  args: {
    layout: "modal", className: "max-w-120", children: <p className="text-sm text-text-primary">{SAMPLE.body}</p>,
    actions: <><Button size="lg" tabIndex={-1}>{SAMPLE.cancel}</Button><Button variant="primary" size="lg" tabIndex={-1}>{SAMPLE.save}</Button></>,
  },
};
export const PlainLayoutOnStage: Story = {
  args: { layout: "plain", actions: undefined, children: <p className="px-6 py-5 text-sm text-text-primary">{SAMPLE.body}</p> },
  render: (args) => <OverlayStage className="grid place-items-center p-10"><DialogSpecimen {...args} /></OverlayStage>,
};
export const Menu: Story = {
  render: () => (
    <MenuSpecimen className="max-w-56" items={[
      { icon: <EditIcon />, label: SAMPLE.edit },
      { icon: <CopyIcon />, label: SAMPLE.copy, highlighted: true },
      { icon: <DeleteIcon />, label: SAMPLE.trash, tone: "danger", separated: true },
    ]} />
  ),
};
export const Drawer: Story = {
  render: () => <DrawerSpecimen title={SAMPLE.drawerTitle} description={SAMPLE.drawerDescription} closeLabel={SAMPLE.close} />,
};
export const DrawerFromStart: Story = {
  render: () => <DrawerSpecimen side="start" title={SAMPLE.drawerTitle} description={SAMPLE.drawerDescription} closeLabel={SAMPLE.close} />,
};
