import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn, userEvent } from "storybook/test";
import { DesignSearch } from "./design-search";

const meta = {
  title: "Design site/DesignSearch",
  component: DesignSearch,
  // Search opens pages with the app router (next/navigation).
  parameters: { nextjs: { appDirectory: true, navigation: { pathname: "/design" } } },
  args: { open: true, onOpenChange: fn() },
} satisfies Meta<typeof DesignSearch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {};
/** Typing filters by page name, or by group when the query starts a group's name. */
export const Filtered: Story = { play: async () => { await userEvent.keyboard("co"); } };
/** Arrow keys move the highlight between pages that exist; unbuilt pages are skipped. */
export const KeyboardHighlight: Story = { play: async () => { await userEvent.keyboard("{ArrowDown}"); } };
export const NoMatches: Story = { play: async () => { await userEvent.keyboard("zzz"); } };
