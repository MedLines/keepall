import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CaptureLinkNote, DocumentNoteSaving, EditItemNotes, NoteEditorField } from "./textarea-examples";

const meta = {
  title: "Design site/TextareaExamples",
  component: EditItemNotes,
} satisfies Meta<typeof EditItemNotes>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EditItem: Story = {};
export const NoteEditor: Story = { render: () => <NoteEditorField /> };
export const CaptureNote: Story = { render: () => <CaptureLinkNote /> };
export const DocumentSaving: Story = { render: () => <DocumentNoteSaving /> };
