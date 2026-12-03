import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { fn } from "storybook/test";
import { NoteFormatControl } from "./note-format-control";

const meta = {
  title: "UI/Composed/NoteFormatControl",
  component: NoteFormatControl,
  args: { format: "plain", onChange: fn() },
  argTypes: { format: { control: "inline-radio", options: ["plain", "markdown"] } },
} satisfies Meta<typeof NoteFormatControl>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {};
export const Markdown: Story = { args: { format: "markdown" } };
export const Disabled: Story = { args: { disabled: true } };

/** Switching keeps the chosen format, as the note editor does. */
export const Interactive: Story = {
  render: function Render(args) {
    const [format, setFormat] = useState(args.format);
    return <NoteFormatControl {...args} format={format} onChange={(next) => { setFormat(next); args.onChange(next); }} />;
  },
};
