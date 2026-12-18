import * as React from "react";
import { Inbox, TriangleAlert, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export type EmptyStateTone = "default" | "error";
export type EmptyStateSize = "sm" | "md";

export interface EmptyStateProps {
  /** Short, specific headline, e.g. "No parts match these filters". */
  title: string;
  description?: React.ReactNode;
  /** Lucide icon rendered in the blueprint tile. */
  icon?: LucideIcon;
  /** Mono overline above the title. */
  eyebrow?: React.ReactNode;
  /** Primary call to action (usually a Button or Link). */
  action?: React.ReactNode;
  /** Optional secondary action rendered beside the primary one. */
  secondaryAction?: React.ReactNode;
  size?: EmptyStateSize;
  tone?: EmptyStateTone;
  className?: string;
}

/**
 * Left-aligned empty / zero-results panel. Every data view should render one
 * with a clear next step rather than a blank region. The blueprint tile ties
 * it to the technical-drawing language used across the product.
 */
export function EmptyState({
  title,
  description,
  icon,
  eyebrow,
  action,
  secondaryAction,
  size = "md",
  tone = "default",
  className,
}: EmptyStateProps) {
  const Icon = icon ?? (tone === "error" ? TriangleAlert : Inbox);
  const error = tone === "error";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-md border border-dashed",
        error ? "border-danger-line bg-danger-soft/35" : "border-line-strong bg-paper-raised",
        className,
      )}
    >
      {/* Corner registration ticks — a quiet drafting-sheet cue. */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute right-0 top-0 size-5 border-b border-l",
          error ? "border-danger-line" : "border-line",
        )}
      />
      <div
        className={cn(
          "flex flex-col gap-4 sm:flex-row sm:items-start",
          size === "md" ? "p-5 sm:gap-5 sm:p-6" : "p-4 sm:gap-4",
        )}
      >
        <div
          className={cn(
            "flex shrink-0 items-center justify-center rounded-sm border",
            size === "md" ? "size-12" : "size-10",
            error
              ? "border-danger-line bg-danger-soft text-danger"
              : "border-blueprint-line bg-blueprint text-blueprint-ink",
          )}
          aria-hidden="true"
        >
          <Icon size={size === "md" ? 20 : 17} strokeWidth={1.75} />
        </div>

        <div className="min-w-0 flex-1">
          {eyebrow ? (
            <p className={cn("spec-label", error && "text-danger")}>{eyebrow}</p>
          ) : null}
          <h3
            className={cn(
              "font-display font-bold leading-tight text-ink",
              eyebrow ? "mt-1" : "",
              size === "md" ? "text-xl" : "text-lg",
            )}
          >
            {title}
          </h3>
          {description ? (
            <p className="mt-1.5 max-w-prose text-sm text-ink-muted">{description}</p>
          ) : null}
          {action || secondaryAction ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {action}
              {secondaryAction}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
