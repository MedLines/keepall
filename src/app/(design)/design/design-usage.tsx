import { DesignSection } from "./design-section";

type Labels = { title: string; description: string; use: string; instead: string };

/** A component page's "When to use" section: where the part fits, and its neighbour when it doesn't (from INDEX.md). */
export function DesignUsage({ labels, use, instead }: { labels: Labels; use: string; instead: string }) {
  return (
    <DesignSection id="usage" title={labels.title} description={labels.description}>
      <dl className="grid gap-px overflow-hidden rounded-panel border border-border-control bg-border-control sm:grid-cols-2">
        <div className="bg-bg-surface p-4 sm:p-6">
          <dt className="text-sm font-medium text-text-primary">{labels.use}</dt>
          <dd className="mt-1.5 text-sm leading-relaxed text-text-secondary text-pretty">{use}</dd>
        </div>
        <div className="bg-bg-surface p-4 sm:p-6">
          <dt className="text-sm font-medium text-text-primary">{labels.instead}</dt>
          <dd className="mt-1.5 text-sm leading-relaxed text-text-secondary text-pretty">{instead}</dd>
        </div>
      </dl>
    </DesignSection>
  );
}
