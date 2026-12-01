/** A component page's "when to use" pair: what the part is for, and which neighbour to reach for instead. */
export function DesignUsage({ useLabel, use, insteadLabel, instead }: { useLabel: string; use: string; insteadLabel: string; instead: string }) {
  return (
    <div className="grid gap-px overflow-hidden rounded-panel border border-border-control bg-border-control sm:grid-cols-2">
      <div className="flex flex-col gap-1.5 bg-bg-surface p-5 sm:p-6">
        <p className="text-sm font-medium text-text-primary">{useLabel}</p>
        <p className="text-sm leading-relaxed text-text-secondary text-pretty">{use}</p>
      </div>
      <div className="flex flex-col gap-1.5 bg-bg-surface p-5 sm:p-6">
        <p className="text-sm font-medium text-text-primary">{insteadLabel}</p>
        <p className="text-sm leading-relaxed text-text-secondary text-pretty">{instead}</p>
      </div>
    </div>
  );
}
