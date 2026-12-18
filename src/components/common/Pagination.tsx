"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn, clamp } from "@/lib/utils";

import { Button } from "./Button";

export type PaginationItem = number | "ellipsis-start" | "ellipsis-end";

export interface PaginationProps {
  /** Current 1-based page. */
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** When provided with pageSize, renders a "Showing X–Y of N" summary. */
  totalItems?: number;
  pageSize?: number;
  /** Plural noun for the summary, e.g. "parts", "suppliers". */
  itemLabel?: string;
  /** Pages shown either side of the current page. Default 1. */
  siblingCount?: number;
  hideOnSinglePage?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Builds the ordered list of page numbers and ellipsis placeholders. */
export function getPaginationItems(page: number, totalPages: number, siblingCount = 1): PaginationItem[] {
  const total = Math.max(1, Math.floor(totalPages));
  const current = clamp(Math.floor(page), 1, total);
  const siblings = Math.max(0, Math.floor(siblingCount));
  const slots = siblings * 2 + 5; // first + last + current + siblings + two ellipses

  if (total <= slots) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const range = (start: number, end: number) =>
    Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index);

  const leftSibling = Math.max(current - siblings, 1);
  const rightSibling = Math.min(current + siblings, total);
  const showLeftEllipsis = leftSibling > 2;
  const showRightEllipsis = rightSibling < total - 1;

  if (!showLeftEllipsis && showRightEllipsis) {
    const leftCount = 3 + siblings * 2;
    return [...range(1, leftCount), "ellipsis-end", total];
  }

  if (showLeftEllipsis && !showRightEllipsis) {
    const rightCount = 3 + siblings * 2;
    return [1, "ellipsis-start", ...range(total - rightCount + 1, total)];
  }

  return [1, "ellipsis-start", ...range(leftSibling, rightSibling), "ellipsis-end", total];
}

/**
 * Spec-sheet pagination: range summary on the left, page controls on the
 * right. Controlled via `page` + `onPageChange`. Works for server-driven
 * pagination — wire `onPageChange` to your query state.
 */
export function Pagination({
  page,
  totalPages,
  onPageChange,
  totalItems,
  pageSize,
  itemLabel = "results",
  siblingCount = 1,
  hideOnSinglePage = false,
  disabled = false,
  className,
}: PaginationProps) {
  const total = Math.max(1, Math.floor(totalPages));
  const current = clamp(Math.floor(page), 1, total);

  if (total <= 1 && hideOnSinglePage) return null;

  const items = getPaginationItems(current, total, siblingCount);

  let summary: React.ReactNode;
  if (typeof totalItems === "number" && typeof pageSize === "number" && pageSize > 0) {
    const start = totalItems === 0 ? 0 : (current - 1) * pageSize + 1;
    const end = Math.min(current * pageSize, totalItems);
    summary = (
      <>
        Showing <span className="text-ink">{start.toLocaleString("en-IN")}</span>–
        <span className="text-ink">{end.toLocaleString("en-IN")}</span> of{" "}
        <span className="text-ink">{Math.max(0, totalItems).toLocaleString("en-IN")}</span> {itemLabel}
      </>
    );
  } else {
    summary = (
      <>
        Page <span className="text-ink">{current}</span> of <span className="text-ink">{total}</span>
      </>
    );
  }

  const goTo = (next: number) => {
    if (disabled) return;
    const target = clamp(next, 1, total);
    if (target !== current) onPageChange(target);
  };

  const numberButton = (item: number) => {
    const active = item === current;
    return (
      <button
        key={item}
        type="button"
        onClick={() => goTo(item)}
        disabled={disabled}
        aria-label={`Go to page ${item}`}
        aria-current={active ? "page" : undefined}
        className={cn(
          "part-number inline-flex h-8 min-w-8 items-center justify-center rounded-sm border px-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petrol-600 disabled:pointer-events-none disabled:opacity-50",
          active
            ? "border-petrol-700 bg-petrol-600 font-semibold text-paper-raised"
            : "border-line-strong bg-paper-raised text-ink-secondary hover:border-ink hover:text-ink active:bg-paper-sunk",
        )}
      >
        {item}
      </button>
    );
  };

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        "flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <p className="part-number text-2xs uppercase tracking-[0.06em] text-ink-muted">{summary}</p>

      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => goTo(current - 1)}
          disabled={disabled || current <= 1}
          aria-label="Go to previous page"
          className="px-2.5"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          <span className="hidden sm:inline">Previous</span>
        </Button>

        <ul className="flex items-center gap-1">
          {items.map((item) =>
            typeof item === "number" ? (
              <li key={item}>{numberButton(item)}</li>
            ) : (
              <li
                key={item}
                aria-hidden="true"
                className="part-number inline-flex h-8 w-6 items-end justify-center pb-1 text-xs text-ink-faint"
              >
                …
              </li>
            ),
          )}
        </ul>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => goTo(current + 1)}
          disabled={disabled || current >= total}
          aria-label="Go to next page"
          className="px-2.5"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight size={14} aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
