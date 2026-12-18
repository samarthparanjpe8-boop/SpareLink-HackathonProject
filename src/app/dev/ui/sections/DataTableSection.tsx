"use client";

import * as React from "react";
import { FilterX } from "lucide-react";

import {
  AvailabilityBadge,
  Button,
  ConditionBadge,
  DataTable,
  EmptyState,
  Pagination,
  SupplierTypeBadge,
  useToast,
  type DataTableColumn,
  type DataTableSort,
} from "@/components/common";
import { formatINR } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import { SAMPLE_PARTS, TABLE_PAGE_SIZE, type SamplePart } from "../bench-data";
import { Panel, Section } from "../bench-ui";

type Density = "comfortable" | "compact";

export function DataTableSection() {
  const { toast } = useToast();
  const [sort, setSort] = React.useState<DataTableSort>({ columnId: "name", direction: "asc" });
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(false);
  const [empty, setEmpty] = React.useState(false);
  const [density, setDensity] = React.useState<Density>("comfortable");
  const timer = React.useRef<number | null>(null);

  React.useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const simulateLoading = () => {
    setEmpty(false);
    setLoading(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setLoading(false);
      timer.current = null;
    }, 1800);
  };

  const handleSortChange = (columnId: string) => {
    setSort((previous) =>
      previous.columnId === columnId
        ? { columnId, direction: previous.direction === "asc" ? "desc" : "asc" }
        : { columnId, direction: "asc" },
    );
    setPage(1);
  };

  const sortedParts = React.useMemo(() => {
    const factor = sort.direction === "asc" ? 1 : -1;
    const list = [...SAMPLE_PARTS];
    list.sort((a, b) => {
      switch (sort.columnId) {
        case "price":
          return (a.price - b.price) * factor;
        case "stock":
          return (a.quantity - b.quantity) * factor;
        case "supplier":
          return a.supplier.localeCompare(b.supplier) * factor;
        case "name":
        default:
          return a.name.localeCompare(b.name) * factor;
      }
    });
    return list;
  }, [sort]);

  const totalItems = empty ? 0 : sortedParts.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / TABLE_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleParts = empty
    ? []
    : sortedParts.slice((currentPage - 1) * TABLE_PAGE_SIZE, currentPage * TABLE_PAGE_SIZE);

  const columns: DataTableColumn<SamplePart>[] = [
    {
      id: "name",
      header: "Part",
      sortable: true,
      cardTitle: true,
      cell: (row) => (
        <div className="min-w-0">
          <p className="text-sm font-medium leading-snug text-ink">{row.name}</p>
          <p className="part-number mt-0.5 text-2xs text-ink-muted">{row.partNumber}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <ConditionBadge condition={row.condition} supplierType={row.supplierType} />
            <span className="text-2xs text-ink-muted">{row.category}</span>
          </div>
        </div>
      ),
    },
    {
      id: "supplier",
      header: "Supplier",
      sortable: true,
      cell: (row) => (
        <div className="min-w-0">
          <p className="text-sm leading-snug text-ink">{row.supplier}</p>
          <p className="mt-0.5 text-2xs text-ink-muted">{row.location}</p>
          <div className="mt-1.5">
            <SupplierTypeBadge type={row.supplierType} compact />
          </div>
        </div>
      ),
    },
    {
      id: "price",
      header: "Unit price",
      align: "right",
      sortable: true,
      cell: (row) => (
        <span className="part-number whitespace-nowrap text-sm font-medium text-ink">
          {formatINR(row.price)}
        </span>
      ),
    },
    {
      id: "stock",
      header: "Stock",
      align: "right",
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col items-end gap-1">
          <AvailabilityBadge status={row.availability} />
          <span className="part-number whitespace-nowrap text-2xs text-ink-muted">
            {row.availability === "made_to_order" ? "Lead time on request" : `${row.quantity} on hand`}
          </span>
        </div>
      ),
    },
  ];

  return (
    <Section
      id="data-table"
      index="07"
      title="DataTable"
      summary="Table ≥768px · stacked cards <768px · loading · empty · sort"
    >
      <Panel title="Parts table · interactive" note="UI-only sample rows — not backend data">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              loading={loading}
              loadingText="Loading…"
              onClick={simulateLoading}
            >
              Simulate loading
            </Button>
            <Button
              size="sm"
              variant={empty ? "primary" : "secondary"}
              onClick={() => {
                setEmpty((value) => !value);
                setPage(1);
              }}
            >
              {empty ? "Restore rows" : "Show empty state"}
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <span className="spec-label">Density</span>
            <div
              role="group"
              aria-label="Table density"
              className="inline-flex rounded-sm border border-line-strong bg-paper-raised p-0.5"
            >
              {(["comfortable", "compact"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={density === option}
                  onClick={() => setDensity(option)}
                  className={cn(
                    "rounded-xs px-2 py-1 font-mono text-2xs uppercase tracking-[0.06em] transition-colors",
                    density === option
                      ? "bg-ink text-paper-raised"
                      : "text-ink-muted hover:text-ink",
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={visibleParts}
          getRowId={(row) => row.id}
          caption="Sample spare parts with supplier, unit price and stock status"
          loading={loading}
          loadingRows={TABLE_PAGE_SIZE}
          density={density}
          sort={sort}
          onSortChange={handleSortChange}
          onRowClick={(row) =>
            toast({
              tone: "info",
              title: "Row activated (demo)",
              description: `${row.name} · ${row.partNumber} — the real app opens the part page.`,
              duration: 3500,
            })
          }
          rowActions={(row) => (
            <Button
              size="sm"
              variant="secondary"
              aria-label={`Request ${row.partNumber}`}
              onClick={() =>
                toast({
                  tone: "info",
                  title: "Request flow (demo)",
                  description: `${row.partNumber} — RequestModal opens from the real part page.`,
                  duration: 3500,
                })
              }
            >
              Request
            </Button>
          )}
          emptyState={
            <EmptyState
              eyebrow="0 matches"
              title="No parts in this view"
              description="The sample rows are hidden to preview the empty state. DataTable falls back to one left-aligned empty panel on every breakpoint."
              icon={FilterX}
              action={
                <Button size="sm" onClick={() => setEmpty(false)}>
                  Restore sample rows
                </Button>
              }
            />
          }
          footer={
            !loading && !empty ? (
              <Pagination
                page={currentPage}
                totalPages={totalPages}
                onPageChange={setPage}
                totalItems={totalItems}
                pageSize={TABLE_PAGE_SIZE}
                itemLabel="parts"
              />
            ) : undefined
          }
        />

        <p className="mt-4 border-t border-line-soft pt-3 text-xs leading-relaxed text-ink-muted">
          Narrow the viewport below 768 px to see the stacked card fallback. It is generated from the same
          column definitions: the <span className="part-number text-ink-secondary">cardTitle</span> column
          becomes the card header, remaining columns become labelled value rows, and{" "}
          <span className="part-number text-ink-secondary">rowActions</span> move to a card footer. Sortable
          headers, row clicks and actions are wired to toasts for this bench.
        </p>
      </Panel>
    </Section>
  );
}
