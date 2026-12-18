import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { UsageStatsSection } from "./usage-stats-setting";

const meta = {
  title: "Settings/UsageStatsSection",
  component: UsageStatsSection,
  args: { on: true, doNotTrack: false, onChange: () => {} },
  decorators: [(Story) => <div className="w-[min(48rem,90vw)]"><Story /></div>],
  render: function Render(args) {
    const [on, setOn] = useState(args.on);
    return <UsageStatsSection {...args} on={on} onChange={setOn} />;
  },
} satisfies Meta<typeof UsageStatsSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const On: Story = {};
export const Off: Story = { args: { on: false } };
/** The browser's Do Not Track setting is on: the switch shows Off and cannot be changed. */
export const DoNotTrack: Story = { args: { doNotTrack: true } };

export const NotCollected: Story = { args: { collected: false } };
export const PseudoLocale: Story = { globals: { language: "en-XA" } };
/** The right-to-left pseudo-locale: the row mirrors. */
export const RightToLeftPseudoLocale: Story = { globals: { language: "ar-XB" } };
