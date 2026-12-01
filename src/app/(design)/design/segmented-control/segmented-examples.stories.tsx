import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { LibraryLayoutSwitch, NoteControls, PdfControls } from "./segmented-examples";

const meta = {
  title: "Design site/SegmentedExamples",
  component: PdfControls,
} satisfies Meta<typeof PdfControls>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PdfItemPage: Story = {};
export const PdfQuickPreview: Story = { args: { controlSize: "md", preview: true } };
export const PdfLoading: Story = { args: { loading: true } };
export const LibraryLayout: Story = { render: () => <LibraryLayoutSwitch /> };
export const NoteEditor: Story = { render: () => <NoteControls /> };
