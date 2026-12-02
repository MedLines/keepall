import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { BackupIcon, DeviceIcon, SettingsIcon } from "@/components/ui/primitives/icons";
import { Tabs } from "./tabs";

const sections = [
  { value: "general", label: "General", icon: SettingsIcon },
  { value: "storage", label: "Storage", icon: DeviceIcon },
  { value: "backup", label: "Backup", icon: BackupIcon },
];

// The Settings tab list: a moving indicator under three tabs, each with its panel.
const meta = {
  title: "UI/Primitives/Tabs",
  parameters: { layout: "padded" },
  render: () => (
    <Tabs.Root defaultValue="general" className="flex max-w-xl flex-col gap-4">
      <Tabs.List aria-label="Settings sections" activateOnFocus className="settings-tab-list relative isolate grid grid-cols-3 gap-1">
        {sections.map(({ value, label, icon: Icon }) => (
          <Tabs.Tab key={value} value={value} className="settings-tab relative z-10 flex min-h-11 items-center justify-center gap-2 border border-transparent px-2 py-2 text-sm font-medium text-text-secondary hover:text-text-primary data-[active]:text-text-primary">
            <Icon /><span>{label}</span>
          </Tabs.Tab>
        ))}
        <Tabs.Indicator renderBeforeHydration className="settings-tab-indicator" />
      </Tabs.List>
      {sections.map(({ value, label }) => (
        <Tabs.Panel key={value} value={value} className="text-sm text-text-primary">{label} settings for this device.</Tabs.Panel>
      ))}
    </Tabs.Root>
  ),
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
