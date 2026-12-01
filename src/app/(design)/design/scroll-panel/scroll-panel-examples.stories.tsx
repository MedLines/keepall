import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { HorizontalPanel, PdfPage, PreviewCaption, PreviewNote } from "./scroll-panel-examples";

const meta = {
  title: "Design site/ScrollPanelExamples",
  component: PreviewNote,
} satisfies Meta<typeof PreviewNote>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Note: Story = {};
export const Caption: Story = { render: () => <PreviewCaption /> };
export const Pdf: Story = { render: () => <PdfPage /> };
export const Horizontal: Story = { render: () => <HorizontalPanel /> };
