"use client";

import * as React from "react";

import { Button, Pagination } from "@/components/common";

import { PAGINATION_PAGE_SIZE, PAGINATION_TOTAL_ITEMS, PAGINATION_TOTAL_PAGES } from "../bench-data";
import { Panel, Section } from "../bench-ui";

const EDGE_NOTES = [
  "Up to seven pages: every number is shown, no ellipsis.",
  "Middle pages: ellipsis on both sides, siblings one each side.",
  "Near either end: the far ellipsis disappears.",
] as const;

export function PaginationSection() {
  const [page, setPage] = React.useState(4);

  return (
    <Section
      id="pagination"
      index="10"
      title="Pagination"
      summary="Controlled · clamped · range summary · ellipsis"
    >
      <Panel
        title="Interactive · 142 parts, 10 per page"
        note="onPageChange receives the next 1-based page"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-ink-secondary">
            Page state: <span className="part-number font-medium text-ink">{page}</span> of{" "}
            <span className="part-number font-medium text-ink">{PAGINATION_TOTAL_PAGES}</span>
          </p>
          <Button size="sm" variant="ghost" onClick={() => setPage(4)}>
            Reset to page 4
          </Button>
        </div>

        <div className="rounded-md border border-line bg-paper-raised px-4 py-3.5">
          <Pagination
            page={page}
            totalPages={PAGINATION_TOTAL_PAGES}
            totalItems={PAGINATION_TOTAL_ITEMS}
            pageSize={PAGINATION_PAGE_SIZE}
            itemLabel="parts"
            onPageChange={setPage}
            className="border-t-0 pt-0"
          />
        </div>

        <ul className="mt-4 grid gap-2 border-t border-line-soft pt-4 text-xs leading-relaxed text-ink-muted sm:grid-cols-3">
          {EDGE_NOTES.map((note) => (
            <li key={note} className="flex items-start gap-2">
              <span aria-hidden="true" className="mt-1.5 inline-block size-1.5 shrink-0 bg-petrol-600" />
              <span>{note}</span>
            </li>
          ))}
        </ul>

        <p className="mt-3 text-xs leading-relaxed text-ink-muted">
          Omit <span className="part-number text-ink-secondary">totalItems</span> /{" "}
          <span className="part-number text-ink-secondary">pageSize</span> to show the compact “Page X of Y”
          summary instead. Prev and Next are disabled at the bounds;{" "}
          <span className="part-number text-ink-secondary">hideOnSinglePage</span> removes the bar when only
          one page exists.
        </p>
      </Panel>
    </Section>
  );
}
