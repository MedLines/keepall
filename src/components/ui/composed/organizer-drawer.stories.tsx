import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { fn } from "storybook/test";
import { OrganizerDrawer } from "./organizer-drawer";
import { TextField } from "@/components/ui/primitives/text-field";

const meta = {
  title: "UI/Composed/OrganizerDrawer",
  component: OrganizerDrawer,
  parameters: { layout: "fullscreen" },
  args: {
    open: true,
    onOpenChange: fn(),
    title: "Organize 3 items",
    description: "Choose a collection and tags for the selected items.",
    disabled: false,
    children: (
      <>
        <TextField label="Collection" defaultValue="Tide pools" />
        <TextField label="Tags" defaultValue="field notes, coast" />
      </>
    ),
  },
  argTypes: {
    side: { control: "inline-radio", options: ["left", "right"] },
    children: { control: false },
  },
} satisfies Meta<typeof OrganizerDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Left: Story = { args: { side: "left" } };
/** disabled: Done and close are off, and the drawer cannot be dismissed while a change saves. */
export const Busy: Story = { args: { disabled: true } };
export const WithError: Story = { args: { error: "The tags could not be saved. Try again." } };

/** container: drawn inside an element instead of the body, and not modal, as the design site shows it. */
export const InContainer: Story = {
  parameters: { layout: "padded" },
  render: function Render(args) {
    const [container, setContainer] = useState<HTMLDivElement | null>(null);
    return (
      <div ref={setContainer} className="relative isolate h-96 max-w-3xl transform-gpu overflow-hidden rounded-panel border border-border-control">
        {container ? <OrganizerDrawer {...args} container={container} /> : null}
      </div>
    );
  },
};
