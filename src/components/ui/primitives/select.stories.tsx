import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CheckIcon, ChevronDownIcon } from "@/components/ui/primitives/icons";
import { buttonClassName } from "./button";
import { MenuHoverList } from "./menu-hover-list";
import { menuItemClassName } from "./menu-item";
import { Select } from "./select";

const options = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "title", label: "Title A–Z" },
];

// Select.Popup brings the shared .ui-menu-popup surface; MenuHoverList adds the gliding highlight.
const meta = {
  title: "UI/Primitives/Select",
  parameters: { layout: "centered" },
  render: () => (
    <Select.Root defaultValue="newest" items={options} defaultOpen modal={false}>
      <Select.Trigger className={buttonClassName()} aria-label="Sort library">
        <Select.Value />
        <ChevronDownIcon />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner align="start" alignItemWithTrigger={false} sideOffset={8} collisionPadding={8} className="z-[90]">
          <Select.Popup className="shell-select-popup flex min-w-[max(9rem,var(--anchor-width))] flex-col overflow-hidden">
            <Select.List aria-label="Sort library">
              <MenuHoverList>
                {options.map((option) => (
                  <Select.Item key={option.value} value={option.value} className={menuItemClassName({ className: "shell-select-option" })}>
                    <Select.ItemText className="min-w-0 flex-1">{option.label}</Select.ItemText>
                    <Select.ItemIndicator><CheckIcon /></Select.ItemIndicator>
                  </Select.Item>
                ))}
              </MenuHoverList>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  ),
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
