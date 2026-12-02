import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { DirectionProvider, useDirection } from "./direction-provider";
import { Tabs } from "./tabs";

function DirectionDemo() {
  const direction = useDirection();
  return (
    <div dir={direction} className="flex flex-col gap-3">
      <p className="text-sm text-text-secondary">Base UI reads the direction: {direction}</p>
      <Tabs.Root defaultValue="first">
        <Tabs.List aria-label="Direction demo" className="settings-tab-list relative isolate inline-flex gap-1">
          {["first", "second", "third"].map((value) => (
            <Tabs.Tab key={value} value={value} className="settings-tab relative z-10 min-h-11 px-3 text-sm font-medium text-text-secondary data-[active]:text-text-primary">{value}</Tabs.Tab>
          ))}
          <Tabs.Indicator className="settings-tab-indicator" />
        </Tabs.List>
      </Tabs.Root>
    </div>
  );
}

// Storybook's toolbar language already sets the direction; these stories force one each way.
const meta = {
  title: "UI/Primitives/DirectionProvider",
  component: DirectionProvider,
  parameters: { layout: "padded" },
  args: { direction: "ltr" },
  argTypes: { direction: { control: "inline-radio", options: ["ltr", "rtl"] } },
  render: (args) => <DirectionProvider {...args}><DirectionDemo /></DirectionProvider>,
} satisfies Meta<typeof DirectionProvider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const LeftToRight: Story = {};
export const RightToLeft: Story = { args: { direction: "rtl" } };
