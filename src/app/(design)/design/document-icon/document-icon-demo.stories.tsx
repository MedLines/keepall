import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { DocumentCardDemo, MarkdownNoteDemo, PdfUnavailableDemo } from "./document-icon-demo";

const meta = {
  title: "Design site/DocumentIconDemo",
  component: DocumentCardDemo,
  parameters: { layout: "centered" },
  args: { format: "text" },
} satisfies Meta<typeof DocumentCardDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TextCard: Story = {};
export const MarkdownCard: Story = { args: { format: "markdown" } };
export const EmptyTextCard: Story = { args: { empty: true } };
export const PdfUnavailable: Story = { render: () => <PdfUnavailableDemo /> };
export const MarkdownNote: Story = { render: () => <MarkdownNoteDemo /> };
