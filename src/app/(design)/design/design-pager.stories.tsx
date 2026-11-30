import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { DESIGN_PAGES } from "@/app/design-site";
import { DesignPager } from "./design-pager";

const page = (slug: string) => DESIGN_PAGES.find((entry) => entry.slug === slug) ?? null;

const meta = {
  title: "Design site/DesignPager",
  component: DesignPager,
  args: { previous: page(""), next: page("button") },
  decorators: [(Story) => <div className="max-w-3xl"><Story /></div>],
} satisfies Meta<typeof DesignPager>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Both: Story = {};
export const NextOnly: Story = { args: { previous: null, next: page("colors") } };
export const PreviousOnly: Story = { args: { previous: page("colors"), next: null } };
