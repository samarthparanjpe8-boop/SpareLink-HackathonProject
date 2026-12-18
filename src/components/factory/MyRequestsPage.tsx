"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Dialog } from "radix-ui";
import {
  Ban,
  ClipboardList,
  ExternalLink,
  History,
  MapPin,
  Plus,
  RefreshCw,
  X,
} from "lucide-react";

import { RequestStatusBadge, VerificationBadge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { useToast } from "@/components/common/Toast";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { FilterSelect, type SelectOption } from "@/components/public/FilterControls";
import {
  FACTORY_CANCELLABLE_STATUSES,
  REQUEST_STATUS_META,
  REQUEST_STATUS_TABS,
} from "@/constants/requestStatuses";
import { FACTORY_ROUTES } from "@/constants/routes";
import { cancelDemoRequest, queryDemoRequests } from "@/lib/demoFactoryData";
import { getErrorMessage, isAbortError } from "@/lib/errors";
import { formatDate, formatMoney, formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { useIndustry } from "@/providers/IndustryProvider";
import { analyticsService, requestService } from "@/services";
import type {
  PaginatedResponse,
  RequestListParams,
  RequestStatus,
  RequestStatusCounts,
  RequestView,
} from "@/types";

import { FactoryPageHeader } from "./FactoryPageHeader";
import { RequestTimeline } from "./RequestTimeline";

const PAGE_LIMIT = 10;

const TRANSACTION_STATUSES: ReadonlySet<RequestStatus> = new Set([
  "accepted",
  "processing",
  "completed",
]);

function tabLabel(tab: "all" | RequestStatus): string {
  if (tab === "all") return "All";
  return REQUEST_STATUS_META[tab].label;
}

/**
 * MyRequestsPage (section 7.4): factory procurement requests with status
 * tabs, industry filtering, DataTable, RequestTimeline detail drawer and
 * cancellation flow with ConfirmDialog.
 */
export function MyRequestsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isDemo } = useAuth();
  const { industries, scopedIndustries, activeIndustryId } = useIndustry();
  const { toast } = useToast();

  const [reloadKey, setReloadKey] = React.useState(0);
  const [response, setResponse] = React.useState<PaginatedResponse<RequestView> | null>(null);
  const [counts, setCounts] = React.useState<RequestStatusCounts | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [selectedRequest, setSelectedRequest] = React.useState<RequestView | null>(null);
  const [cancelTarget, setCancelTarget] = React.useState<RequestView | null>(null);
  const [cancelNote, setCancelNote] = React.useState("");

  const statusParam = searchParams.get("status");
  const activeTab: "all" | RequestStatus =
    statusParam && (REQUEST_STATUS_TABS as readonly string[]).includes(statusParam)
      ? (statusParam as "all" | RequestStatus)
      : "all";

  const rawIndustryParam = searchParams.get("industryId");
  const effectiveIndustryId =
    rawIndustryParam === "all"
      ? undefined
      : rawIndustryParam || activeIndustryId || undefined;

  const pageRaw = Number(searchParams.get("page") ?? "1");
  const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1;

  const requestIdParam = searchParams.get("requestId");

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

  /* Load requests & status counts */
  React.useEffect(() => {
    const query: RequestListParams = {
      status: activeTab === "all" ? undefined : activeTab,
      industryId: effectiveIndustryId,
      page,
      limit: PAGE_LIMIT,
    };

    if (isDemo) {
      queueMicrotask(() => {
        const res = queryDemoRequests(query);
        setResponse({ success: true, data: res.data, pagination: res.pagination });
        setCounts(res.counts);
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

    Promise.all([
      requestService.listMyRequests(query, { signal: controller.signal }),
      analyticsService.getFactoryAnalytics({ signal: controller.signal }).catch(() => null),
    ])
      .then(([reqRes, analytics]) => {
        if (cancelled) return;
        setResponse(reqRes);
        if (analytics?.requestStatusCounts) setCounts(analytics.requestStatusCounts);
        setLoading(false);
      })
      .catch((caught) => {
        if (cancelled || isAbortError(caught)) return;
        setError(getErrorMessage(caught, "Could not load your requests."));
        setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isDemo, activeTab, effectiveIndustryId, page, reloadKey]);

  /* Auto-open drawer when navigated with ?requestId=... */
  React.useEffect(() => {
    if (!requestIdParam || !response?.data) return;
    const match = response.data.find((r) => r._id === requestIdParam || r.requestId === requestIdParam);
    if (match) {
      queueMicrotask(() => setSelectedRequest(match));
      return;
    }
    if (!isDemo) {
      requestService
        .getRequest(requestIdParam)
        .then((fetched) => setSelectedRequest(fetched))
        .catch(() => {});
    }
  }, [requestIdParam, response?.data, isDemo]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      const updated = isDemo
        ? cancelDemoRequest(cancelTarget._id, cancelNote)
        : await requestService.cancelRequest(cancelTarget._id, {
            ...(cancelNote.trim() ? { note: cancelNote.trim() } : {}),
          });

      toast({
        tone: "info",
        title: `Request ${updated.requestId} cancelled`,
        description: updated.sparePartId.name,
      });

      if (selectedRequest?._id === updated._id) {
        setSelectedRequest(updated);
      }
      setCancelNote("");
      setReloadKey((k) => k + 1);
    } catch (caught) {
      toast({
        tone: "error",
        title: "Could not cancel request",
        description: getErrorMessage(caught),
      });
      throw caught;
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

  const columns: DataTableColumn<RequestView>[] = [
    {
      id: "requestId",
      header: "Request",
      cardTitle: true,
      cell: (row) => (
        <div>
          <span className="part-number block text-xs font-semibold text-petrol-700">{row.requestId}</span>
          <span className="mt-0.5 block text-xs text-ink-muted">{row.industryId.name}</span>
        </div>
      ),
    },
    {
      id: "part",
      header: "Spare part",
      cell: (row) => (
        <div className="min-w-0">
          <p className="font-semibold text-ink">{row.sparePartId.name}</p>
          <p className="part-number mt-0.5 text-2xs text-ink-muted">{row.sparePartId.partNumber}</p>
        </div>
      ),
    },
    {
      id: "supplier",
      header: "Supplier",
      cell: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-ink">{row.supplierId.businessName}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <VerificationBadge status={row.supplierId.verificationStatus} />
            <span className="text-2xs text-ink-muted">{row.supplierId.city}</span>
          </div>
        </div>
      ),
    },
    {
      id: "qtyPrice",
      header: "Qty & Quote",
      align: "right",
      cell: (row) => {
        const unit = row.quotedPrice ?? row.targetPrice ?? row.sparePartId.price;
        const priceLabel = row.quotedPrice
          ? "Quoted"
          : row.targetPrice
            ? "Target"
            : "Listed";
        return (
          <div>
            <p className="font-mono text-sm font-semibold text-ink">{formatNumber(row.quantity)} units</p>
            <p className="mt-0.5 text-2xs text-ink-muted">
              {priceLabel}: <span className="font-mono text-ink-secondary">{formatMoney(unit)}</span>
            </p>
          </div>
        );
      },
    },
    {
      id: "status",
      header: "Status",
      cell: (row) => <RequestStatusBadge status={row.status} />,
    },
    {
      id: "updated",
      header: "Updated",
      cell: (row) => (
        <span className="font-mono text-xs text-ink-muted">{formatDate(row.updatedAt)}</span>
      ),
    },
  ];

  const rows = response?.data ?? [];
  const pagination = response?.pagination;
  const canCancel = (req: RequestView) => FACTORY_CANCELLABLE_STATUSES.includes(req.status);

  return (
    <div className="space-y-6">
      <FactoryPageHeader
        title="My Requests"
        description="Track quotations, supplier responses, confirmed orders and full status timelines for every part request."
        actions={
          <Button asChild variant="primary" size="sm">
            <Link href={FACTORY_ROUTES.parts}>
              <Plus size={14} aria-hidden="true" />
              New part request
            </Link>
          </Button>
        }
      />

      {/* Tabs + Industry filter */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Filter requests by status"
          className="flex flex-wrap gap-1.5"
        >
          {REQUEST_STATUS_TABS.map((tab) => {
            const active = activeTab === tab;
            const count = counts ? counts[tab] : undefined;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => updateParams({ status: tab === "all" ? undefined : tab })}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 text-xs font-semibold transition-colors",
                  active
                    ? "border-petrol-700 bg-petrol-600 text-paper-raised"
                    : "border-line bg-paper-raised text-ink-secondary hover:border-line-strong hover:text-ink",
                )}
              >
                <span>{tabLabel(tab)}</span>
                {typeof count === "number" ? (
                  <span
                    className={cn(
                      "rounded-xs px-1 font-mono text-2xs",
                      active ? "bg-petrol-800 text-paper-raised" : "bg-paper-sunk text-ink-muted",
                    )}
                  >
                    {count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="w-full lg:w-64">
          <FilterSelect
            aria-label="Filter requests by industry"
            value={effectiveIndustryId ?? "all"}
            onChange={(val) => updateParams({ industryId: val })}
            options={industryOptions}
          />
        </div>
      </div>

      {error && !loading ? (
        <EmptyState
          tone="error"
          title="Could not load requests"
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
          caption="Factory spare-part procurement requests"
          columns={columns}
          rows={rows}
          getRowId={(r) => r._id}
          loading={loading}
          loadingRows={5}
          onRowClick={(row) => setSelectedRequest(row)}
          rowActions={(row) => (
            <>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<History size={13} aria-hidden="true" />}
                onClick={() => setSelectedRequest(row)}
              >
                Timeline
              </Button>
              {canCancel(row) ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setCancelNote("");
                    setCancelTarget(row);
                  }}
                >
                  Cancel
                </Button>
              ) : null}
            </>
          )}
          emptyState={
            <EmptyState
              icon={ClipboardList}
              eyebrow={activeTab === "all" ? "0 requests" : `0 ${tabLabel(activeTab).toLowerCase()} requests`}
              title={
                activeTab === "all"
                  ? "No spare-part requests yet"
                  : `No ${tabLabel(activeTab).toLowerCase()} requests`
              }
              description="Requests submitted from Find Spare Parts appear here with live status history and supplier quotes."
              action={
                activeTab !== "all" ? (
                  <Button variant="secondary" size="sm" onClick={() => updateParams({ status: undefined })}>
                    Show all requests
                  </Button>
                ) : (
                  <Button asChild size="sm">
                    <Link href={FACTORY_ROUTES.parts}>Find spare parts</Link>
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
                itemLabel="requests"
                onPageChange={(nextPage) => updateParams({ page: String(nextPage) }, false)}
                hideOnSinglePage
              />
            ) : null
          }
        />
      )}

      {/* Request Detail & RequestTimeline Drawer */}
      <Dialog.Root
        open={Boolean(selectedRequest)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedRequest(null);
            if (requestIdParam) updateParams({ requestId: undefined }, false);
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/55 data-[state=open]:animate-fade-in" />
          <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col border-l border-line-strong bg-paper-elevated shadow-drawer outline-none data-[state=open]:animate-drawer-in-right">
            {selectedRequest ? (
              <>
                <header className="flex shrink-0 items-start justify-between gap-4 border-b border-line bg-paper-raised px-5 py-4 sm:px-6">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="part-number text-xs font-semibold text-petrol-700">
                        {selectedRequest.requestId}
                      </span>
                      <RequestStatusBadge status={selectedRequest.status} />
                    </div>
                    <Dialog.Title className="mt-1.5 font-display text-2xl font-bold leading-tight text-ink">
                      {selectedRequest.sparePartId.name}
                    </Dialog.Title>
                    <Dialog.Description className="mt-1 text-xs text-ink-muted">
                      Part no. {selectedRequest.sparePartId.partNumber} · {selectedRequest.supplierId.businessName}
                    </Dialog.Description>
                  </div>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close request drawer"
                      className="-mr-1 inline-flex size-8 shrink-0 items-center justify-center rounded-sm border border-transparent text-ink-muted hover:border-line hover:bg-paper-sunk hover:text-ink"
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  </Dialog.Close>
                </header>

                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
                  {/* Specification & Quote Summary */}
                  <dl className="grid gap-3 rounded-md border border-line bg-paper p-4 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="spec-label">Quantity</dt>
                      <dd className="mt-1 font-mono text-sm font-semibold text-ink">
                        {formatNumber(selectedRequest.quantity)} units
                      </dd>
                    </div>
                    <div>
                      <dt className="spec-label">Pricing</dt>
                      <dd className="mt-1 space-y-0.5 text-ink-secondary">
                        {selectedRequest.quotedPrice !== undefined ? (
                          <p className="font-mono font-semibold text-petrol-800">
                            Quoted: {formatMoney(selectedRequest.quotedPrice)} / unit
                          </p>
                        ) : null}
                        {selectedRequest.targetPrice !== undefined ? (
                          <p className="font-mono">
                            Target: {formatMoney(selectedRequest.targetPrice)} / unit
                          </p>
                        ) : null}
                        <p className="font-mono text-ink-muted">
                          Listed: {formatMoney(selectedRequest.sparePartId.price)} / unit
                        </p>
                      </dd>
                    </div>
                    <div>
                      <dt className="spec-label">Required delivery date</dt>
                      <dd className="mt-1 font-mono text-ink">
                        {formatDate(selectedRequest.requiredDeliveryDate)}
                      </dd>
                    </div>
                    <div>
                      <dt className="spec-label">Industry</dt>
                      <dd className="mt-1 text-ink">{selectedRequest.industryId.name}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="spec-label flex items-center gap-1">
                        <MapPin size={11} aria-hidden="true" />
                        Delivery location
                      </dt>
                      <dd className="mt-1 leading-relaxed text-ink-secondary">
                        {selectedRequest.deliveryLocation}
                      </dd>
                    </div>
                    {selectedRequest.additionalRequirements ? (
                      <div className="sm:col-span-2">
                        <dt className="spec-label">Additional requirements</dt>
                        <dd className="mt-1 leading-relaxed text-ink-secondary">
                          {selectedRequest.additionalRequirements}
                        </dd>
                      </div>
                    ) : null}
                  </dl>

                  {/* Timeline */}
                  <RequestTimeline request={selectedRequest} />
                </div>

                <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line bg-paper px-5 py-3.5 sm:px-6">
                  <div className="flex flex-wrap items-center gap-2">
                    {TRANSACTION_STATUSES.has(selectedRequest.status) ? (
                      <Button asChild variant="secondary" size="sm">
                        <Link href={FACTORY_ROUTES.transactions}>
                          View in transactions
                          <ExternalLink size={13} aria-hidden="true" />
                        </Link>
                      </Button>
                    ) : null}
                    {canCancel(selectedRequest) ? (
                      <Button
                        variant="danger"
                        size="sm"
                        leftIcon={<Ban size={13} aria-hidden="true" />}
                        onClick={() => {
                          setCancelNote("");
                          setCancelTarget(selectedRequest);
                        }}
                      >
                        Cancel request
                      </Button>
                    ) : null}
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => setSelectedRequest(null)}>
                    Close
                  </Button>
                </footer>
              </>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Cancel Request Confirmation */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
        tone="danger"
        title={`Cancel ${cancelTarget?.requestId ?? "request"}?`}
        description="Withdrawing this request notifies the supplier and closes it permanently."
        confirmLabel="Cancel request"
        cancelLabel="Keep request"
        onConfirm={handleConfirmCancel}
      >
        <div className="space-y-1.5">
          <label htmlFor="cancel-request-note" className="spec-label block text-ink-secondary">
            Cancellation note (optional)
          </label>
          <input
            id="cancel-request-note"
            type="text"
            value={cancelNote}
            onChange={(e) => setCancelNote(e.target.value)}
            placeholder="E.g. Sourced locally for urgent shift change"
            className={fieldControlClass()}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
