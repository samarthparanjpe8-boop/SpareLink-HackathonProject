"use client";
import * as React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyState } from "./EmptyState";
import { Skeleton } from "./SkeletonLoader";
const ALIGN = {
    left: "text-left",
    center: "text-center",
    right: "text-right",
};
const HEADER_CELL_WIDTHS = ["78%", "62%", "70%", "54%", "66%", "58%", "74%"];
function isInteractiveTarget(target) {
    return (target instanceof Element &&
        Boolean(target.closest("a, button, input, select, textarea, label, [role='button'], [data-row-ignore]")));
}
/**
 * Responsive data table in the SpareLink spec-sheet idiom:
 *  - >= md (768px): a real <table> with sticky-looking ruled header and a
 *    trailing actions column when `rowActions` is supplied.
 *  - < md: stacked summary cards built from the same column definitions, with
 *    one optional title column and label/value definition rows.
 *
 * Handles loading (matching skeletons) and empty states. Controlled sorting
 * and pagination are wired by the caller.
 */
export function DataTable({ columns, rows, getRowId, caption, loading = false, loadingRows = 5, emptyState, rowActions, rowActionsHeader = "Actions", onRowClick, sort, onSortChange, density = "comfortable", footer, className, }) {
    const dense = density === "compact";
    const titleColumn = columns.find((column) => column.cardTitle) ?? null;
    const cardColumns = columns.filter((column) => !column.hideOnCard && !column.cardTitle);
    const skeletonCount = Math.max(1, loadingRows);
    const headPad = dense ? "px-3.5 py-2" : "px-4 py-2.5";
    const cellPad = dense ? "px-3.5 py-2.5" : "px-4 py-3.5";
    const handleRowClick = (row) => (event) => {
        if (!onRowClick || isInteractiveTarget(event.target))
            return;
        onRowClick(row);
    };
    const handleRowKeyDown = (row) => (event) => {
        if (!onRowClick || event.target !== event.currentTarget)
            return;
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onRowClick(row);
        }
    };
    /* ---------------------------------------------------------------- */
    /* Loading                                                          */
    /* ---------------------------------------------------------------- */
    if (loading) {
        return (<div role="status" aria-live="polite" aria-busy="true" className={cn("w-full", className)}>
        <span className="sr-only">{caption} — loading</span>

        {/* Desktop skeleton table */}
        <div aria-hidden="true" className="hidden overflow-hidden rounded-md border border-line bg-paper-raised md:block">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-ink bg-paper-sunk/60">
                  {columns.map((column) => (<th key={column.id} scope="col" className={cn(headPad, ALIGN[column.align ?? "left"])}>
                      <Skeleton className="h-2.5 w-20"/>
                    </th>))}
                  {rowActions ? (<th scope="col" className={cn(headPad, "text-right")}>
                      <Skeleton className="ml-auto h-2.5 w-14"/>
                    </th>) : null}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: skeletonCount }).map((_, rowIndex) => (<tr key={rowIndex} className="border-b border-line-soft last:border-b-0">
                    {columns.map((column, colIndex) => (<td key={column.id} className={cn(cellPad, ALIGN[column.align ?? "left"])}>
                        <Skeleton className={cn("h-3.5", ALIGN[column.align ?? "left"] === "text-right" && "ml-auto")} style={{
                        width: HEADER_CELL_WIDTHS[(rowIndex + colIndex) % HEADER_CELL_WIDTHS.length],
                    }}/>
                      </td>))}
                    {rowActions ? (<td className={cn(cellPad, "text-right")}>
                        <Skeleton className="ml-auto h-7 w-20"/>
                      </td>) : null}
                  </tr>))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile skeleton cards */}
        <div aria-hidden="true" className="space-y-2.5 md:hidden">
          {Array.from({ length: skeletonCount }).map((_, index) => (<div key={index} className="rounded-md border border-line bg-paper-raised p-4">
              <Skeleton className="h-4 w-3/5"/>
              <Skeleton className="mt-2 h-2.5 w-2/5"/>
              <div className="mt-4 space-y-2.5 border-t border-line-soft pt-3">
                <div className="flex justify-between gap-4">
                  <Skeleton className="h-2.5 w-16"/>
                  <Skeleton className="h-2.5 w-24"/>
                </div>
                <div className="flex justify-between gap-4">
                  <Skeleton className="h-2.5 w-20"/>
                  <Skeleton className="h-2.5 w-16"/>
                </div>
              </div>
            </div>))}
        </div>
      </div>);
    }
    /* ---------------------------------------------------------------- */
    /* Empty                                                            */
    /* ---------------------------------------------------------------- */
    if (rows.length === 0) {
        return (<div className={cn("w-full", className)}>
        {emptyState ?? (<EmptyState eyebrow="0 records" title="No records to show" description="There is nothing to display for the current view yet. Adjust the filters or check back after new activity."/>)}
      </div>);
    }
    /* ---------------------------------------------------------------- */
    /* Data                                                             */
    /* ---------------------------------------------------------------- */
    return (<div className={cn("w-full", className)}>
      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-md border border-line bg-paper-raised shadow-card md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">{caption}</caption>
            <thead>
              <tr className="border-b border-ink bg-paper-sunk/60">
                {columns.map((column) => {
            const align = column.align ?? "left";
            const activeSort = sort?.columnId === column.id ? sort.direction : null;
            const canSort = Boolean(column.sortable && onSortChange);
            return (<th key={column.id} scope="col" aria-sort={activeSort === "asc"
                    ? "ascending"
                    : activeSort === "desc"
                        ? "descending"
                        : undefined} className={cn("whitespace-nowrap font-mono text-2xs font-medium uppercase tracking-[0.08em] text-ink-muted", headPad, ALIGN[align], column.headerClassName)}>
                      {canSort ? (<button type="button" onClick={() => onSortChange?.(column.id)} className={cn("inline-flex items-center gap-1 rounded-xs font-mono text-2xs font-medium uppercase tracking-[0.08em] transition-colors hover:text-ink", activeSort ? "text-ink" : "text-ink-muted", align === "right" && "flex-row-reverse")}>
                          {column.header}
                          {activeSort === "asc" ? (<ArrowUp size={12} aria-hidden="true"/>) : activeSort === "desc" ? (<ArrowDown size={12} aria-hidden="true"/>) : (<ArrowUpDown size={12} aria-hidden="true" className="text-ink-faint"/>)}
                        </button>) : (column.header)}
                    </th>);
        })}
                {rowActions ? (<th scope="col" className={cn("whitespace-nowrap text-right font-mono text-2xs font-medium uppercase tracking-[0.08em] text-ink-muted", headPad)}>
                    {rowActionsHeader}
                  </th>) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {rows.map((row) => {
            const rowId = getRowId(row);
            return (<tr key={rowId} tabIndex={onRowClick ? 0 : undefined} onClick={onRowClick ? handleRowClick(row) : undefined} onKeyDown={onRowClick ? handleRowKeyDown(row) : undefined} className={cn("bg-paper-raised align-top transition-colors duration-100", onRowClick &&
                    "cursor-pointer hover:bg-paper-elevated focus-visible:bg-paper-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-petrol-600")}>
                    {columns.map((column) => (<td key={column.id} className={cn("text-ink", cellPad, ALIGN[column.align ?? "left"], column.className)}>
                        {column.cell(row)}
                      </td>))}
                    {rowActions ? (<td className={cn("whitespace-nowrap text-right", cellPad)}>
                        <div className="inline-flex items-center justify-end gap-1.5">{rowActions(row)}</div>
                      </td>) : null}
                  </tr>);
        })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile card fallback */}
      <ul className="space-y-2.5 md:hidden" aria-label={caption}>
        {rows.map((row) => {
            const rowId = getRowId(row);
            return (<li key={rowId} onClick={onRowClick ? handleRowClick(row) : undefined} className={cn("overflow-hidden rounded-md border border-line bg-paper-raised shadow-card", onRowClick && "cursor-pointer active:bg-paper-sunk/50")}>
              <div className={dense ? "p-3.5" : "p-4"}>
                {titleColumn ? (<div className="mb-3 border-b border-line-soft pb-3">{titleColumn.cell(row)}</div>) : null}

                {cardColumns.length > 0 ? (<dl className="space-y-2">
                    {cardColumns.map((column) => column.cardWide ? (<div key={column.id} className="pt-0.5">
                          {column.cell(row)}
                        </div>) : (<div key={column.id} className="flex items-start justify-between gap-4">
                          <dt className="shrink-0 pt-0.5 font-mono text-2xs font-medium uppercase tracking-[0.08em] text-ink-muted">
                            {column.header}
                          </dt>
                          <dd className={cn("min-w-0 text-right text-sm text-ink", column.className)}>
                            {column.cell(row)}
                          </dd>
                        </div>))}
                  </dl>) : null}
              </div>

              {rowActions ? (<div className="flex flex-wrap items-center justify-end gap-2 border-t border-line-soft bg-paper/70 px-4 py-2.5">
                  {rowActions(row)}
                </div>) : null}
            </li>);
        })}
      </ul>

      {footer ? <div className="mt-4">{footer}</div> : null}
    </div>);
}
