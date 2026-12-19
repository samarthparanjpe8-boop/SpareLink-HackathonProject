import * as React from "react";
import { cn } from "@/lib/utils";
/** Numbered bench section with a ruled header. */
export function Section({ id, index, title, summary, children }) {
    return (<section id={id} className="scroll-mt-16">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1 border-b border-ink pb-3">
        <div className="flex items-baseline gap-3">
          <span className="part-number text-xs font-medium text-petrol-700">{index}</span>
          <h2 className="font-display text-3xl font-bold leading-none text-ink">{title}</h2>
        </div>
        <p className="spec-label pb-0.5">{summary}</p>
      </div>
      <div className="mt-5">{children}</div>
    </section>);
}
/** Bordered specimen panel with a quiet caption strip. */
export function Panel({ title, note, children, className, contentClassName }) {
    return (<div className={cn("overflow-hidden rounded-md border border-line bg-paper-raised", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line bg-paper-sunk/50 px-4 py-2.5">
        <h3 className="font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-ink-secondary">
          {title}
        </h3>
        {note ? <p className="text-xs text-ink-muted">{note}</p> : null}
      </div>
      <div className={cn("p-4 sm:p-5", contentClassName)}>{children}</div>
    </div>);
}
export function wait(ms) {
    return new Promise((resolve) => {
        setTimeout(resolve, ms);
    });
}
