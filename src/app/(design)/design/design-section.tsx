import type { ReactNode } from "react";

/** An H2 section of a design page: a title, one line of description, then its examples. */
export function DesignSection({ id, title, description, children }: { id: string; title: string; description: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24">
      <h2 id={`${id}-title`} className="text-heading font-semibold tracking-heading">{title}</h2>
      <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-text-secondary text-pretty">{description}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

/** A frame of live examples on the page's surface, with hairlines between them; each child is one DesignExample. */
export function ExampleGrid({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`grid gap-px overflow-hidden rounded-panel border border-border-control bg-border-control ${className}`}>{children}</div>;
}

/**
 * One live example with its caption underneath. Content sits at the top of the cell, so labels line up across
 * a row whatever each example holds below them, and the caption stays at the bottom.
 */
export function DesignExample({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <figure className={`flex min-w-0 flex-col bg-bg-surface ${className}`}>
      <div className="flex min-h-28 flex-1 flex-wrap content-start items-start justify-center gap-3 p-4 sm:p-6">{children}</div>
      <figcaption className="px-4 pb-3 text-center text-xs text-text-secondary">{label}</figcaption>
    </figure>
  );
}
