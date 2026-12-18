import * as React from "react";

export interface SectionHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Optional right-aligned action (usually a text link or button). */
  action?: React.ReactNode;
  className?: string;
}

/** Shared landing-section heading row: display title, short lede, optional action. */
export function SectionHeader({ title, description, action, className }: SectionHeaderProps) {
  return (
    <div className={className ?? "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"}>
      <div className="max-w-2xl">
        <h2 className="text-display-sm text-ink">{title}</h2>
        {description ? <p className="mt-2.5 text-md text-ink-secondary">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
