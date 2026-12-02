import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@/components/ui/primitives/button";
import { DesignExample, DesignSection, ExampleGrid } from "./design-section";

// Invented sample text, kept out of the JSX like the site's own catalogue text.
const SAMPLE = { save: "Save changes", secondary: "Secondary", primary: "Primary" };

const meta = {
  title: "Design site/DesignSection",
  component: DesignSection,
  args: { id: "variants", title: "Variants", description: "One primary per surface.", children: null },
  render: (args) => (
    <DesignSection {...args}>
      <ExampleGrid className="grid-cols-2">
        <DesignExample label={SAMPLE.secondary}><Button>{SAMPLE.save}</Button></DesignExample>
        <DesignExample label={SAMPLE.primary}><Button variant="primary">{SAMPLE.save}</Button></DesignExample>
      </ExampleGrid>
    </DesignSection>
  ),
} satisfies Meta<typeof DesignSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
