import * as React from "react";

import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Primitives                                                          */
/* ------------------------------------------------------------------ */

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  rounded?: "xs" | "sm" | "md" | "lg" | "full";
}

const SKELETON_RADIUS: Record<NonNullable<SkeletonProps["rounded"]>, string> = {
  xs: "rounded-xs",
  sm: "rounded-sm",
  md: "rounded-md",
  lg: "rounded-lg",
  full: "rounded-pill",
};

/** Single animated placeholder block. Purely decorative (aria-hidden). */
export function Skeleton({ rounded = "sm", className, ...rest }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-skeleton bg-paper-deep", SKELETON_RADIUS[rounded], className)}
      {...rest}
    />
  );
}

export interface SkeletonTextProps {
  lines?: number;
  /** Width of the last line, e.g. "62%". */
  lastLineWidth?: string;
  className?: string;
  lineClassName?: string;
}

/** Stack of text-line placeholders; the last line is deliberately shorter. */
export function SkeletonText({ lines = 3, lastLineWidth = "62%", className, lineClassName }: SkeletonTextProps) {
  const safeLines = Math.max(1, lines);
  return (
    <div aria-hidden="true" className={cn("space-y-2", className)}>
      {Array.from({ length: safeLines }).map((_, index) => (
        <Skeleton
          key={index}
          className={cn("h-3", index === safeLines - 1 ? "" : "w-full", lineClassName)}
          style={index === safeLines - 1 ? { width: lastLineWidth } : undefined}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Composite loader                                                    */
/* ------------------------------------------------------------------ */

export type SkeletonVariant = "text" | "card" | "list" | "table" | "kpi" | "chart" | "form";

export interface SkeletonLoaderProps {
  variant?: SkeletonVariant;
  /** Number of cards / list rows / KPI tiles. */
  count?: number;
  /** Lines for `text`, rows for `table`. */
  lines?: number;
  /** Columns for `table` (excluding the leading label column is not required). */
  columns?: number;
  /** Screen-reader label announced while loading. */
  label?: string;
  className?: string;
}

const CELL_WIDTHS = ["72%", "58%", "66%", "48%", "62%", "54%", "70%"] as const;
const CHART_BARS = [38, 52, 44, 66, 58, 78, 70, 88, 64, 80, 74, 92] as const;

/**
 * Loading placeholders shaped like the content that will replace them, so
 * pages do not jump when data arrives. Announces itself politely to
 * assistive tech via `role="status"` and an sr-only label.
 */
export function SkeletonLoader({
  variant = "text",
  count = 3,
  lines,
  columns = 4,
  label = "Loading content",
  className,
}: SkeletonLoaderProps) {
  const safeCount = Math.max(1, count);
  const safeColumns = Math.max(1, columns);
  const safeLines = Math.max(1, lines ?? (variant === "text" ? 3 : 4));

  let body: React.ReactNode;

  switch (variant) {
    case "card":
      body = (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: safeCount }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-md border border-line bg-paper-raised">
              <Skeleton rounded="xs" className="aspect-[16/10] w-full" />
              <div className="space-y-2.5 p-4">
                <Skeleton className="h-2.5 w-1/3" />
                <Skeleton className="h-4 w-5/6" />
                <SkeletonText lines={2} />
                <div className="flex items-center justify-between border-t border-line-soft pt-3">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-7 w-24" />
                </div>
              </div>
            </div>
          ))}
        </div>
      );
      break;

    case "list":
      body = (
        <div className="divide-y divide-line-soft overflow-hidden rounded-md border border-line bg-paper-raised">
          {Array.from({ length: safeCount }).map((_, index) => (
            <div key={index} className="flex items-center gap-3.5 px-4 py-3.5">
              <Skeleton className="size-9 shrink-0" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3.5" style={{ width: `${52 + ((index * 7) % 26)}%` }} />
                <Skeleton className="h-2.5 w-2/5" />
              </div>
              <Skeleton className="h-5 w-16 shrink-0" />
            </div>
          ))}
        </div>
      );
      break;

    case "table":
      body = (
        <div className="overflow-hidden rounded-md border border-line bg-paper-raised">
          <div className="flex gap-4 border-b border-ink bg-paper-sunk/70 px-4 py-2.5">
            {Array.from({ length: safeColumns }).map((_, index) => (
              <Skeleton key={index} className="h-2.5 flex-1" />
            ))}
          </div>
          {Array.from({ length: safeLines }).map((_, rowIndex) => (
            <div
              key={rowIndex}
              className="flex items-center gap-4 border-b border-line-soft px-4 py-3.5 last:border-b-0"
            >
              {Array.from({ length: safeColumns }).map((_, colIndex) => (
                <Skeleton
                  key={colIndex}
                  className="h-3.5 flex-1"
                  style={{
                    width: CELL_WIDTHS[(rowIndex + colIndex) % CELL_WIDTHS.length],
                    flexBasis: CELL_WIDTHS[(rowIndex + colIndex + 2) % CELL_WIDTHS.length],
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      );
      break;

    case "kpi":
      body = (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: safeCount }).map((_, index) => (
            <div key={index} className="rounded-md border border-line bg-paper-raised p-4">
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-2.5 w-24" />
                <Skeleton className="size-5" />
              </div>
              <Skeleton className="mt-4 h-8 w-2/3" />
              <Skeleton className="mt-3 h-2.5 w-1/2" />
            </div>
          ))}
        </div>
      );
      break;

    case "chart":
      body = (
        <div className="rounded-md border border-line bg-paper-raised p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-2">
              <Skeleton className="h-2.5 w-28" />
              <Skeleton className="h-5 w-48" />
            </div>
            <div className="flex gap-3">
              <Skeleton className="h-2.5 w-16" />
              <Skeleton className="h-2.5 w-16" />
            </div>
          </div>
          <div className="mt-6 flex h-52 items-end gap-2 border-b border-l border-line px-3 pb-0 pt-4 sm:gap-3">
            {CHART_BARS.map((height, index) => (
              <Skeleton
                key={index}
                rounded="xs"
                className="flex-1"
                style={{ height: `${height}%`, animationDelay: `${index * 55}ms` }}
              />
            ))}
          </div>
          <div className="mt-2 flex justify-between pl-3">
            <Skeleton className="h-2.5 w-10" />
            <Skeleton className="h-2.5 w-10" />
            <Skeleton className="h-2.5 w-10" />
            <Skeleton className="h-2.5 w-10" />
          </div>
        </div>
      );
      break;

    case "form":
      body = (
        <div className="space-y-5 rounded-md border border-line bg-paper-raised p-5">
          {Array.from({ length: Math.max(2, safeCount) }).map((_, index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-2.5 w-28" />
              <Skeleton className="h-9 w-full" />
              {index === 0 ? <Skeleton className="h-2.5 w-48 opacity-70" /> : null}
            </div>
          ))}
          <div className="flex justify-end gap-2 border-t border-line-soft pt-4">
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-9 w-32" />
          </div>
        </div>
      );
      break;

    case "text":
    default:
      body = <SkeletonText lines={safeLines} className="max-w-prose" />;
      break;
  }

  return (
    <div role="status" aria-live="polite" aria-busy="true" className={cn("w-full", className)}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">{body}</div>
    </div>
  );
}
