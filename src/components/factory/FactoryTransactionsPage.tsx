"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Dialog } from "radix-ui";
import {
  Building2,
  Download,
  ExternalLink,
  Info,
  ReceiptText,
  RefreshCw,
  X,
} from "lucide-react";

import { TransactionStatusBadge, VerificationBadge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { useToast } from "@/components/common/Toast";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { FilterField, FilterSelect, type SelectOption } from "@/components/public/FilterControls";
import { TRANSACTION_STATUS_META } from "@/constants/requestStatuses";
import { FACTORY_ROUTES } from "@/constants/routes";
import { queryDemoTransactions } from "@/lib/demoFactoryData";
import { getErrorMessage, isAbortError } from "@/lib/errors";
import { formatDate, formatDateTime, formatINR, formatNumber } from "@/lib/formatters";
import { useAuth } from "@/providers/AuthProvider";
import { useIndustry } from "@/providers/IndustryProvider";
import { transactionService } from "@/services";
import type {
  PaginatedResponse,
  TransactionListParams,
  TransactionStatus,
  TransactionView,
} from "@/types";

import { FactoryPageHeader } from "./FactoryPageHeader";

const PAGE_LIMIT = 10;

const STATUS_OPTIONS: readonly SelectOption[] = [
  { value: "", label: "All statuses" },
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Processing" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildTransactionsCsv(rows: readonly TransactionView[]): string {
  const headers = [
    "Transaction ID",
    "Request ID",
    "Date",
    "Part Name",
    "Part Number",
    "Component Category",
    "Industry",
    "Supplier",
    "Supplier City",
    "Quantity",
    "Unit Price (INR)",
    "Total Amount (INR)",
    "Transaction Status",
    "Payment Status",
    "Delivery Status",
  ];
  const lines = [headers.map(escapeCsvCell).join(",")];
  for (const row of rows) {
    lines.push(
      [
        row.transactionId,
        row.requestId?.requestId ?? "",
        row.transactionDate,
        row.sparePartId.name,
        row.sparePartId.partNumber,
        row.componentCategory,
        row.industryId.name,
        row.supplierId.businessName,
        row.supplierId.city,
        row.quantity,
        row.unitPrice,
        row.totalAmount,
        row.transactionStatus,
        row.paymentStatus,
        row.deliveryStatus,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }
  return lines.join("\r\n");
}

/**
 * FactoryTransactionsPage (section 7.5): confirmed procurement transaction
 * history with date-range, industry, category & status filters, slide-over
 * detail drawer and CSV export.
 */
export function FactoryTransactionsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isDemo } = useAuth();
  const { industries, scopedIndustries, activeIndustryId } = useIndustry();
  const { toast } = useToast();

  const [reloadKey, setReloadKey] = React.useState(0);
  const [response, setResponse] = React.useState<PaginatedResponse<TransactionView> | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [exporting, setExporting] = React.useState(false);

  const [selectedTxn, setSelectedTxn] = React.useState<TransactionView | null>(null);

  const rawIndustryParam = searchParams.get("industryId");
  const effectiveIndustryId =
    rawIndustryParam === "all"
      ? undefined
      : rawIndustryParam || activeIndustryId || undefined;

  const filters: TransactionListParams = React.useMemo(() => {
    const pageRaw = Number(searchParams.get("page") ?? "1");
    const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1;
    return {
      fromDate: searchParams.get("fromDate") || undefined,
      toDate: searchParams.get("toDate") || undefined,
      industryId: effectiveIndustryId,
      category: searchParams.get("category") || undefined,
      status: (searchParams.get("status") as TransactionStatus) || undefined,
      page,
      limit: PAGE_LIMIT,
    };
  }, [searchParams, effectiveIndustryId]);

  const txnIdParam = searchParams.get("txnId");

  const updateParams = React.useCallback(
    (patch: Record<string, string | undefined>, resetPage = true) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, val] of Object.entries(patch)) {
        if (val === undefined || val === "") next.delete(key);
        else next.set(key, val);
      }
      if (resetPage) next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const clearFilters = React.useCallback(() => {
    const next = new URLSearchParams();
    if (activeIndustryId) next.set("industryId", "all");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [activeIndustryId, pathname, router]);

  const filtersKey = JSON.stringify(filters);
  React.useEffect(() => {
    if (isDemo) {
      queueMicrotask(() => {
        setResponse(queryDemoTransactions(filters));
        setLoading(false);
        setError(null);
      });
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        setLoading(true);
        setError(null);
      }
    });

    transactionService
      .listTransactions(filters, { signal: controller.signal })
      .then((res) => {
        if (cancelled) return;
        setResponse(res);
        setLoading(false);
      })
      .catch((caught) => {
        if (cancelled || isAbortError(caught)) return;
        setError(getErrorMessage(caught, "Could not load transactions."));
        setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- filtersKey captures every filter field
  }, [isDemo, filtersKey, reloadKey]);

  /* Auto-open detail drawer when ?txnId=... is present */
  React.useEffect(() => {
    if (!txnIdParam || !response?.data) return;
    const found = response.data.find((t) => t._id === txnIdParam || t.transactionId === txnIdParam);
    if (found) {
      queueMicrotask(() => setSelectedTxn(found));
      return;
    }
    if (!isDemo) {
      transactionService
        .getTransaction(txnIdParam)
        .then((fetched) => setSelectedTxn(fetched))
        .catch(() => {});
    }
  }, [txnIdParam, response?.data, isDemo]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      let exportRows: TransactionView[];
      if (isDemo) {
        exportRows = queryDemoTransactions({ ...filters, page: 1, limit: 500 }).data;
      } else {
        const res = await transactionService.listTransactions({
          ...filters,
          page: 1,
          limit: 500,
        });
        exportRows = res.data ?? [];
      }

      if (exportRows.length === 0) {
        toast({ tone: "warning", title: "No transactions to export" });
        return;
      }

      const csv = buildTransactionsCsv(exportRows);
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const stamp = new Date().toISOString().slice(0, 10);
      anchor.href = url;
      anchor.download = `sparelink-factory-transactions-${stamp}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      toast({
        tone: "success",
        title: "CSV exported",
        description: `${exportRows.length} transaction record${exportRows.length === 1 ? "" : "s"} downloaded.`,
      });
    } catch (caught) {
      toast({
        tone: "error",
        title: "CSV export failed",
        description: getErrorMessage(caught),
      });
    } finally {
      setExporting(false);
    }
  };

  const industryOptions = React.useMemo<SelectOption[]>(() => {
    const scopedSet = new Set(scopedIndustries.map((i) => i._id));
    return [
      { value: "all", label: "All industries" },
      ...industries.map((ind) => ({
        value: ind._id,
        label: scopedSet.has(ind._id) ? `${ind.name} (Your plant)` : ind.name,
      })),
    ];
  }, [industries, scopedIndustries]);

  const categoryOptions = React.useMemo<SelectOption[]>(() => {
    const set = new Set<string>();
    const selectedInd = industries.find((i) => i._id === effectiveIndustryId);
    for (const c of selectedInd?.componentCategories ?? []) set.add(c);
    for (const row of response?.data ?? []) {
      if (row.componentCategory) set.add(row.componentCategory);
    }
    if (filters.category) set.add(filters.category);
    return [
      { value: "", label: "All categories" },
      ...Array.from(set)
        .sort()
        .map((c) => ({ value: c, label: c })),
    ];
  }, [industries, effectiveIndustryId, response?.data, filters.category]);

  const rows = React.useMemo(() => response?.data ?? [], [response?.data]);
  const pagination = response?.pagination;

  const pageConfirmedTotal = React.useMemo(
    () =>
      rows
        .filter((r) => r.transactionStatus !== "cancelled")
        .reduce((sum, r) => sum + r.totalAmount, 0),
    [rows],
  );

  const columns: DataTableColumn<TransactionView>[] = [
    {
      id: "transactionId",
      header: "Transaction",
      cardTitle: true,
      cell: (row) => (
        <div>
          <span className="part-number block text-xs font-semibold text-petrol-700">
            {row.transactionId}
          </span>
          <span className="mt-0.5 block text-xs text-ink-muted">{row.industryId.name}</span>
        </div>
      ),
    },
    {
      id: "date",
      header: "Date",
      cell: (row) => (
        <span className="font-mono text-xs text-ink-secondary">{formatDate(row.transactionDate)}</span>
      ),
    },
    {
      id: "part",
      header: "Spare part",
      cell: (row) => (
        <div className="min-w-0">
          <p className="font-semibold text-ink">{row.sparePartId.name}</p>
          <p className="part-number mt-0.5 text-2xs text-ink-muted">
            {row.sparePartId.partNumber} · {row.componentCategory}
          </p>
        </div>
      ),
    },
    {
      id: "supplier",
      header: "Supplier",
      cell: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-ink">{row.supplierId.businessName}</p>
          <p className="text-2xs text-ink-muted">{row.supplierId.city}</p>
        </div>
      ),
    },
    {
      id: "qty",
      header: "Qty",
      align: "right",
      cell: (row) => <span className="font-mono text-xs font-medium">{formatNumber(row.quantity)}</span>,
    },
    {
      id: "totalAmount",
      header: "Total",
      align: "right",
      cell: (row) => (
        <div className="text-right">
          <span className="font-mono text-sm font-semibold text-ink">{formatINR(row.totalAmount)}</span>
          <span className="block font-mono text-2xs text-ink-muted">
            {formatINR(row.unitPrice)} / unit
          </span>
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: (row) => <TransactionStatusBadge status={row.transactionStatus} />,
    },
  ];

  const hasFilters = Boolean(
    filters.fromDate || filters.toDate || filters.industryId || filters.category || filters.status,
  );

  return (
    <div className="space-y-6">
      <FactoryPageHeader
        title="Transaction History"
        description="Confirmed procurement ledger generated when suppliers accept spare-part requests. Export filtered records to CSV or inspect any order."
        actions={
          <Button
            variant="secondary"
            size="sm"
            loading={exporting}
            loadingText="Exporting…"
            leftIcon={<Download size={14} aria-hidden="true" />}
            onClick={() => void handleExportCsv()}
          >
            Export CSV
          </Button>
        }
      />

      {/* Filter bar */}
      <section
        aria-label="Transaction filters"
        className="space-y-3 rounded-md border border-line bg-paper-raised p-4 shadow-card"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <FilterField label="From date" htmlFor="txn-from-date">
            <input
              id="txn-from-date"
              type="date"
              value={filters.fromDate ?? ""}
              onChange={(e) => updateParams({ fromDate: e.target.value || undefined })}
              className={fieldControlClass()}
            />
          </FilterField>

          <FilterField label="To date" htmlFor="txn-to-date">
            <input
              id="txn-to-date"
              type="date"
              value={filters.toDate ?? ""}
              onChange={(e) => updateParams({ toDate: e.target.value || undefined })}
              className={fieldControlClass()}
            />
          </FilterField>

          <FilterField label="Industry" htmlFor="txn-industry">
            <FilterSelect
              id="txn-industry"
              value={effectiveIndustryId ?? "all"}
              onChange={(val) => updateParams({ industryId: val })}
              options={industryOptions}
            />
          </FilterField>

          <FilterField label="Category" htmlFor="txn-category">
            <FilterSelect
              id="txn-category"
              value={filters.category ?? ""}
              onChange={(val) => updateParams({ category: val || undefined })}
              options={categoryOptions}
            />
          </FilterField>

          <FilterField label="Status" htmlFor="txn-status">
            <FilterSelect
              id="txn-status"
              value={filters.status ?? ""}
              onChange={(val) => updateParams({ status: val || undefined })}
              options={STATUS_OPTIONS}
            />
          </FilterField>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <span className="spec-label">
              {loading
                ? "Loading…"
                : pagination
                  ? `${formatNumber(pagination.total)} transaction${pagination.total === 1 ? "" : "s"}`
                  : "0 transactions"}
            </span>
            {!loading && rows.length > 0 ? (
              <span className="text-ink-secondary">
                Page confirmed total:{" "}
                <strong className="font-mono text-ink">{formatINR(pageConfirmedTotal)}</strong>
              </span>
            ) : null}
          </div>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 font-semibold text-petrol-700 hover:underline"
            >
              <X size={12} aria-hidden="true" />
              Reset filters
            </button>
          ) : null}
        </div>
      </section>

      {/* Table */}
      {error && !loading ? (
        <EmptyState
          tone="error"
          title="Could not load transaction history"
          description={error}
          action={
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw size={14} aria-hidden="true" />}
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Retry
            </Button>
          }
        />
      ) : (
        <DataTable
          caption="Factory confirmed transaction history"
          columns={columns}
          rows={rows}
          getRowId={(r) => r._id}
          loading={loading}
          loadingRows={5}
          onRowClick={(row) => setSelectedTxn(row)}
          rowActions={(row) => (
            <Button variant="secondary" size="sm" onClick={() => setSelectedTxn(row)}>
              Details
            </Button>
          )}
          emptyState={
            <EmptyState
              icon={ReceiptText}
              eyebrow="0 transactions"
              title="No transactions match these filters"
              description="Confirmed transactions appear here automatically when a supplier accepts one of your requests."
              action={
                hasFilters ? (
                  <Button variant="secondary" size="sm" onClick={clearFilters}>
                    Reset filters
                  </Button>
                ) : (
                  <Button asChild size="sm">
                    <Link href={FACTORY_ROUTES.requests}>View my requests</Link>
                  </Button>
                )
              }
            />
          }
          footer={
            pagination ? (
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                totalItems={pagination.total}
                pageSize={pagination.limit}
                itemLabel="transactions"
                onPageChange={(nextPage) => updateParams({ page: String(nextPage) }, false)}
                hideOnSinglePage
              />
            ) : null
          }
        />
      )}

      {/* Transaction Detail Drawer */}
      <Dialog.Root
        open={Boolean(selectedTxn)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedTxn(null);
            if (txnIdParam) updateParams({ txnId: undefined }, false);
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/55 data-[state=open]:animate-fade-in" />
          <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col border-l border-line-strong bg-paper-elevated shadow-drawer outline-none data-[state=open]:animate-drawer-in-right">
            {selectedTxn ? (
              <>
                <header className="flex shrink-0 items-start justify-between gap-4 border-b border-line bg-paper-raised px-5 py-4 sm:px-6">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="part-number text-xs font-semibold text-petrol-700">
                        {selectedTxn.transactionId}
                      </span>
                      <TransactionStatusBadge status={selectedTxn.transactionStatus} />
                    </div>
                    <Dialog.Title className="mt-1.5 font-display text-2xl font-bold leading-tight text-ink">
                      {selectedTxn.sparePartId.name}
                    </Dialog.Title>
                    <Dialog.Description className="mt-1 font-mono text-2xs text-ink-muted">
                      Recorded {formatDateTime(selectedTxn.transactionDate)}
                    </Dialog.Description>
                  </div>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close transaction drawer"
                      className="-mr-1 inline-flex size-8 shrink-0 items-center justify-center rounded-sm border border-transparent text-ink-muted hover:border-line hover:bg-paper-sunk hover:text-ink"
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  </Dialog.Close>
                </header>

                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
                  {/* Totals banner */}
                  <div className="grid grid-cols-3 gap-px overflow-hidden rounded-md border border-line bg-line">
                    <div className="bg-paper p-3">
                      <p className="spec-label">Quantity</p>
                      <p className="mt-1 font-mono text-lg font-bold text-ink">
                        {formatNumber(selectedTxn.quantity)}
                      </p>
                    </div>
                    <div className="bg-paper p-3">
                      <p className="spec-label">Unit price</p>
                      <p className="mt-1 font-mono text-lg font-bold text-ink">
                        {formatINR(selectedTxn.unitPrice)}
                      </p>
                    </div>
                    <div className="bg-paper-raised p-3">
                      <p className="spec-label text-petrol-700">Total value</p>
                      <p className="mt-1 font-mono text-lg font-bold text-petrol-800">
                        {formatINR(selectedTxn.totalAmount)}
                      </p>
                    </div>
                  </div>

                  {/* Part & Industry details */}
                  <dl className="grid gap-3 rounded-md border border-line bg-paper p-4 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="spec-label">Part number</dt>
                      <dd className="part-number mt-1 font-medium text-ink">
                        {selectedTxn.sparePartId.partNumber}
                      </dd>
                    </div>
                    <div>
                      <dt className="spec-label">Component category</dt>
                      <dd className="mt-1 text-ink">{selectedTxn.componentCategory}</dd>
                    </div>
                    <div>
                      <dt className="spec-label">Industry</dt>
                      <dd className="mt-1 text-ink">{selectedTxn.industryId.name}</dd>
                    </div>
                    <div>
                      <dt className="spec-label">Status note</dt>
                      <dd className="mt-1 text-ink-secondary">
                        {TRANSACTION_STATUS_META[selectedTxn.transactionStatus].description}
                      </dd>
                    </div>
                  </dl>

                  {/* Supplier counterparty */}
                  <div className="rounded-md border border-line bg-paper p-4 text-xs">
                    <p className="spec-label">Supplier counterparty</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Building2 size={14} aria-hidden="true" className="text-ink-faint" />
                      <span className="text-sm font-semibold text-ink">
                        {selectedTxn.supplierId.businessName}
                      </span>
                      <VerificationBadge status={selectedTxn.supplierId.verificationStatus} />
                    </div>
                    <p className="mt-1 text-ink-muted">
                      {[
                        selectedTxn.supplierId.address,
                        selectedTxn.supplierId.city,
                        selectedTxn.supplierId.state,
                        selectedTxn.supplierId.pinCode,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  </div>

                  {/* Linked request */}
                  {selectedTxn.requestId ? (
                    <div className="rounded-md border border-line bg-paper p-4 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <p className="spec-label">Originating request</p>
                        <Link
                          href={`${FACTORY_ROUTES.requests}?requestId=${encodeURIComponent(selectedTxn.requestId._id)}`}
                          className="inline-flex items-center gap-1 font-semibold text-petrol-700 hover:underline"
                        >
                          {selectedTxn.requestId.requestId}
                          <ExternalLink size={11} aria-hidden="true" />
                        </Link>
                      </div>
                      <p className="mt-1.5 text-ink-secondary">{selectedTxn.requestId.deliveryLocation}</p>
                    </div>
                  ) : null}

                  {/* Payment & logistics status honesty note */}
                  <p className="flex items-start gap-2 rounded-sm border border-line bg-paper-sunk px-3.5 py-2.5 text-xs leading-relaxed text-ink-secondary">
                    <Info size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-ink-muted" />
                    <span>
                      Payment (<span className="font-mono">{selectedTxn.paymentStatus}</span>) and delivery (
                      <span className="font-mono">{selectedTxn.deliveryStatus}</span>) settlement occur offline directly between factory and supplier.
                    </span>
                  </p>
                </div>

                <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-line bg-paper px-5 py-3.5 sm:px-6">
                  <Button variant="secondary" size="sm" onClick={() => setSelectedTxn(null)}>
                    Close
                  </Button>
                </footer>
              </>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
