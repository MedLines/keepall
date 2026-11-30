import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { DesignChrome } from "./design-chrome";

// Invented page body; the frame around it is the real one.
const SAMPLE = { title: "Colors", body: "Page sections render here." };

const meta = {
  title: "Design site/DesignChrome",
  component: DesignChrome,
  // The frame uses next/navigation (search opens pages with the app router).
  parameters: { layout: "fullscreen", nextjs: { appDirectory: true, navigation: { pathname: "/design/colors" } } },
  args: {
    current: "colors",
    children: (
      <main className="px-8 py-10">
        <h1 className="text-4xl font-semibold tracking-heading">{SAMPLE.title}</h1>
        <p className="mt-4 text-text-secondary">{SAMPLE.body}</p>
      </main>
    ),
  },
} satisfies Meta<typeof DesignChrome>;

export default meta;
type Story = StoryObj<typeof meta>;

/** From 1024px the sidebar shows; a narrower canvas shows the header with search and the navigation drawer. */
export const Default: Story = {};
