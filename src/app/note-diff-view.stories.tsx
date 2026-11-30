import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent } from "storybook/test";
import { NoteCompareButton, NoteDiffView } from "./note-diff-view";

const plan = `# Studio site refresh

Reference: https://studio.example/brief

## Goals
- [x] Pick a type scale
- [ ] Draft the ==dark theme== palette
- [ ] Test the grid at 390px

| Page | Status |
| --- | --- |
| Home | Draft |
| Work | Not started |`;

const appended = `${plan}

## Update
- Two of the saved grids use a 12-column layout.
- The palette notes match the ==dark dashboard== reference.`;

const replaced = appended.replace("- [ ] Draft the ==dark theme== palette", "- [x] Draft the ==dark theme== palette (see Palette ideas)");

/** The whole note now beside what an agent's change makes it, line by line or rendered. */
const meta = {
  title: "Agents/NoteDiffView",
  component: NoteDiffView,
  args: {
    open: true, onOpenChange: fn(), title: "Studio site refresh", before: plan, after: appended, format: "markdown",
    included: true, onIncludedChange: fn(),
  },
  render: function Render(args) {
    const [included, setIncluded] = useState(args.included);
    return <NoteDiffView {...args} included={included} onIncludedChange={(next) => { setIncluded(next); args.onIncludedChange?.(next); }} />;
  },
} satisfies Meta<typeof NoteDiffView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Append: Story = {
  play: async ({ args }) => {
    await expect(await screen.findByText("+4 lines")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Leave out this change" }));
    await expect(args.onIncludedChange).toHaveBeenCalledWith(false);
  },
};
export const Replace: Story = { args: { after: replaced } };
export const Rendered: Story = { args: { after: replaced, initialMode: "rendered" } };
export const LeftOut: Story = { args: { included: false } };
export const EmptyBefore: Story = { args: { before: "", after: "About: colour ideas for the portfolio.", format: "plain" } };

export const FromButton: Story = {
  render: (args) => <NoteCompareButton title={args.title} before={args.before} after={args.after} format={args.format} included onIncludedChange={fn()} />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Compare the note on “Studio site refresh”" }));
    await expect(await screen.findByRole("dialog", { name: "Compare note" })).toBeVisible();
  },
};
