"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bookmark,
  ClipboardList,
  Info,
  Layers,
  ReceiptText,
  RefreshCw,
  Search,
  Sparkles,
  Wrench,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  Badge,
  RequestStatusBadge,
  TransactionStatusBadge,
} from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { industryShortName } from "@/constants/industries";
import { REQUEST_STATUS_META } from "@/constants/requestStatuses";
import { FACTORY_ROUTES } from "@/constants/routes";
import {
  getDemoFactoryAnalytics,
  getDemoReorderRecommendations,
  listDemoSavedSuppliers,
  queryDemoRequests,
  queryDemoTransactions,
} from "@/lib/demoFactoryData";
import { getErrorMessage, isAbortError } from "@/lib/errors";
import {
  formatDate,
  formatINR,
  formatINRCompact,
  formatMoney,
  formatNumber,
  formatRelativeDays,
} from "@/lib/formatters";
import { resolveIcon } from "@/lib/iconMap";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { useIndustry } from "@/providers/IndustryProvider";
import { aiService, analyticsService, factoryService, requestService, transactionService } from "@/services";
import type {
  FactoryAnalytics,
  ReorderRecommendationsResponse,
  RequestStatus,
  RequestView,
  SavedSupplierView,
  TransactionView,
} from "@/types";

import { FactoryPageHeader } from "./FactoryPageHeader";

interface OverviewSnapshot {
  analytics: FactoryAnalytics;
  recentRequests: RequestView[];
  recentTransactions: TransactionView[];
  savedSuppliers: SavedSupplierView[];
  reorder: ReorderRecommendationsResponse | null;
}

function SpendTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: { label: string; value: number; volume: number } }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload;
  if (!datum) return null;
  return (
    <div className="rounded-md border border-line-strong bg-paper-elevated px-3 py-2 text-xs shadow-raised">
      <p className="spec-label">{datum.label}</p>
      <p className="mt-1 font-mono font-semibold text-ink">{formatINR(datum.value)}</p>
      <p className="mt-0.5 text-ink-muted">{formatNumber(datum.volume)} confirmed orders</p>
    </div>
  );
}

const PIPELINE_STATUSES: readonly RequestStatus[] = [
  "pending",
  "quoted",
  "accepted",
  "processing",
  "completed",
];

/**
 * Factory workspace Overview (section 7.1): factual KPIs, industry-aware quick
 * categories & plant machinery shortcuts, monthly spend trend, recent requests
 * & transactions, and AI reorder alerts separated from confirmed history.
 */
export function FactoryOverviewView() {
  const router = useRouter();
  const { factoryProfile, isDemo } = useAuth();
  const { activeIndustry, activeIndustryId, scopedIndustries } = useIndustry();

  const [quickQuery, setQuickQuery] = React.useState("");
  const [reloadKey, setReloadKey] = React.useState(0);
  const [snapshot, setSnapshot] = React.useState<OverviewSnapshot | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (isDemo) {
      queueMicrotask(() => {
        setSnapshot({
          analytics: getDemoFactoryAnalytics(activeIndustryId),
          recentRequests: queryDemoRequests({
            industryId: activeIndustryId ?? undefined,
            page: 1,
            limit: 5,
          }).data,
          recentTransactions: queryDemoTransactions({
            industryId: activeIndustryId ?? undefined,
            page: 1,
            limit: 5,
          }).data,
          savedSuppliers: listDemoSavedSuppliers(),
          reorder: getDemoReorderRecommendations(activeIndustry?.name ?? null),
        });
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

    const load = async () => {
      try {
        const [analytics, reqRes, txnRes, saved, reorder] = await Promise.all([
          analyticsService.getFactoryAnalytics({ signal: controller.signal }),
          requestService.listMyRequests(
            { industryId: activeIndustryId ?? undefined, page: 1, limit: 5 },
            { signal: controller.signal },
          ),
          transactionService.listTransactions(
            { industryId: activeIndustryId ?? undefined, page: 1, limit: 5 },
            { signal: controller.signal },
          ),
          factoryService.listSavedSuppliers({ signal: controller.signal }),
          aiService.getReorderRecommendations({ signal: controller.signal }).catch(() => null),
        ]);
        if (cancelled) return;
        setSnapshot({
          analytics,
          recentRequests: reqRes.data ?? [],
          recentTransactions: txnRes.data ?? [],
          savedSuppliers: saved ?? [],
          reorder,
        });
        setLoading(false);
      } catch (caught) {
        if (cancelled || isAbortError(caught)) return;
        setError(getErrorMessage(caught, "Could not load your factory overview."));
        setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isDemo, activeIndustryId, activeIndustry?.name, reloadKey]);

  const handleQuickSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (quickQuery.trim()) params.set("q", quickQuery.trim());
    if (activeIndustryId) params.set("industryId", activeIndustryId);
    const qs = params.toString();
    router.push(qs ? `${FACTORY_ROUTES.parts}?${qs}` : FACTORY_ROUTES.parts);
  };

  /* Industry-aware quick categories & plant machinery */
  const quickCategories = React.useMemo(() => {
    const source = activeIndustry ? [activeIndustry] : scopedIndustries;
    const seen = new Set<string>();
    const list: string[] = [];
    for (const ind of source) {
      for (const cat of ind.componentCategories ?? []) {
        if (!seen.has(cat)) {
          seen.add(cat);
          list.push(cat);
        }
      }
    }
    return list.slice(0, 12);
  }, [activeIndustry, scopedIndustries]);

  const plantMachinery = React.useMemo(() => {
    const mine = factoryProfile?.machinery ?? [];
    if (!activeIndustry) return mine;
    const relevant = new Set(activeIndustry.relevantMachinery.map((m) => m.toLowerCase()));
    const matched = mine.filter((m) => relevant.has(m.toLowerCase()));
    return matched.length > 0 ? matched : activeIndustry.relevantMachinery.slice(0, 8);
  }, [activeIndustry, factoryProfile?.machinery]);

  const analytics = snapshot?.analytics;
  const openRequestsCount = analytics
    ? analytics.requestStatusCounts.pending +
      analytics.requestStatusCounts.quoted +
      analytics.requestStatusCounts.accepted +
      analytics.requestStatusCounts.processing
    : 0;

  const activeIndustrySpend = React.useMemo(() => {
    if (!analytics || !activeIndustry) return null;
    const entry = analytics.spendByIndustry.find(
      (item) => item.label.toLowerCase() === activeIndustry.name.toLowerCase(),
    );
    return entry?.value ?? 0;
  }, [analytics, activeIndustry]);

  return (
    <div className="space-y-6">
      <FactoryPageHeader
        title="Overview"
        description={
          factoryProfile
            ? `${factoryProfile.companyName} · ${[factoryProfile.city, factoryProfile.state].filter(Boolean).join(", ")}`
            : "Factual procurement metrics, industry-scoped shortcuts and AI reorder estimates."
        }
        actions={
          <>
            <Button asChild variant="secondary" size="sm">
              <Link href={FACTORY_ROUTES.requests}>
                <ClipboardList size={14} aria-hidden="true" />
                My requests
              </Link>
            </Button>
            <Button asChild variant="primary" size="sm">
              <Link href={FACTORY_ROUTES.parts}>
                <Search size={14} aria-hidden="true" />
                Find spare parts
              </Link>
            </Button>
          </>
        }
      />

      {/* Quick search + active industry banner */}
      <section
        aria-label="Quick spare-part lookup"
        className="rounded-md border border-line bg-paper-raised p-4 shadow-card sm:p-5"
      >
        <form onSubmit={handleQuickSearch} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
            />
            <input
              type="search"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder={
                activeIndustry
                  ? `Search ${industryShortName(activeIndustry)} parts, part numbers, or brands…`
                  : "Search part name, part number (e.g. 6205-2RS), manufacturer, or machinery…"
              }
              aria-label="Quick search spare parts"
              className={fieldControlClass({ className: "h-10 pl-9" })}
            />
          </div>
          <Button type="submit" size="md" className="h-10 shrink-0" rightIcon={<ArrowRight size={14} aria-hidden="true" />}>
            Search catalogue
          </Button>
        </form>
      </section>

      {error && !loading ? (
        <EmptyState
          tone="error"
          title="Could not load factory overview"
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
      ) : null}

      {/* KPI strip */}
      <section aria-label="Key procurement metrics">
        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="rounded-md border border-line bg-paper-raised p-4">
                <Skeleton className="h-2.5 w-24" />
                <Skeleton className="mt-3 h-8 w-20" />
                <Skeleton className="mt-2.5 h-3 w-36" />
              </div>
            ))}
          </div>
        ) : snapshot && analytics ? (
          <dl className="grid gap-px overflow-hidden rounded-md border border-line bg-line shadow-card sm:grid-cols-2 xl:grid-cols-4">
            <div className="bg-paper-raised p-4 sm:p-5">
              <dt className="spec-label">Open requests</dt>
              <dd className="mt-2 font-display text-kpi font-bold leading-none text-ink">
                {formatNumber(openRequestsCount)}
              </dd>
              <dd className="mt-2 text-xs text-ink-muted">
                {formatNumber(analytics.requestStatusCounts.quoted)} quoted ·{" "}
                {formatNumber(analytics.requestStatusCounts.pending)} pending
              </dd>
            </div>

            <div className="bg-paper-raised p-4 sm:p-5">
              <dt className="spec-label">Confirmed orders</dt>
              <dd className="mt-2 font-display text-kpi font-bold leading-none text-ink">
                {formatNumber(analytics.confirmedTransactions)}
              </dd>
              <dd className="mt-2 text-xs text-ink-muted">
                {formatNumber(analytics.requestStatusCounts.completed)} completed ·{" "}
                {formatNumber(analytics.totalRequests)} total requests
              </dd>
            </div>

            <div className="bg-paper-raised p-4 sm:p-5">
              <dt className="spec-label">
                {activeIndustry ? `${industryShortName(activeIndustry)} spend` : "Confirmed spend"}
              </dt>
              <dd
                className="mt-2 font-display text-kpi font-bold leading-none text-ink"
                title={formatINR(activeIndustrySpend ?? analytics.totalSpend)}
              >
                {formatINRCompact(activeIndustrySpend ?? analytics.totalSpend)}
              </dd>
              <dd className="mt-2 text-xs text-ink-muted">
                Avg order {formatINR(analytics.averageOrderValue)}
              </dd>
            </div>

            <div className="bg-paper-raised p-4 sm:p-5">
              <dt className="spec-label">Saved suppliers</dt>
              <dd className="mt-2 font-display text-kpi font-bold leading-none text-ink">
                {formatNumber(snapshot.savedSuppliers.length)}
              </dd>
              <dd className="mt-2 text-xs text-ink-muted">
                <Link
                  href={FACTORY_ROUTES.savedSuppliers}
                  className="font-medium text-petrol-700 underline-offset-4 hover:underline"
                >
                  Open saved shortlist →
                </Link>
              </dd>
            </div>
          </dl>
        ) : null}
      </section>

      {/* Industry-aware widget: quick categories + plant machinery + spend chart */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-md border border-line bg-paper-raised p-5 shadow-card lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line-soft pb-3.5">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-blueprint text-blueprint-ink"
              >
                {React.createElement(resolveIcon(activeIndustry?.icon, Layers), { size: 17 })}
              </span>
              <div>
                <p className="spec-label text-petrol-700">Industry-aware procurement</p>
                <h2 className="mt-0.5 font-display text-2xl font-bold leading-tight text-ink">
                  {activeIndustry ? activeIndustry.name : "All linked plant industries"}
                </h2>
              </div>
            </div>
            <Link
              href={FACTORY_ROUTES.industries}
              className="text-xs font-semibold text-petrol-700 underline-offset-4 hover:underline"
            >
              Manage industries
            </Link>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <p className="spec-label">Quick component categories</p>
              {quickCategories.length === 0 ? (
                <p className="mt-1.5 text-xs text-ink-muted">
                  Link an industry on your factory profile to surface component shortcuts.
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {quickCategories.map((category) => {
                    const params = new URLSearchParams({ componentCategory: category });
                    if (activeIndustryId) params.set("industryId", activeIndustryId);
                    return (
                      <Link
                        key={category}
                        href={`${FACTORY_ROUTES.parts}?${params.toString()}`}
                        className="inline-flex items-center rounded-xs border border-line bg-paper px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-petrol-600 hover:bg-petrol-50 hover:text-petrol-900"
                      >
                        {category}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border-t border-line-soft pt-3.5">
              <p className="spec-label flex items-center gap-1.5">
                <Wrench size={12} aria-hidden="true" />
                {activeIndustry ? "Relevant plant machinery" : "Your plant machinery"}
              </p>
              {plantMachinery.length === 0 ? (
                <p className="mt-1.5 text-xs text-ink-muted">
                  Add machinery on your profile to jump straight to compatible spare parts.
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {plantMachinery.map((machine) => {
                    const params = new URLSearchParams({ q: machine });
                    if (activeIndustryId) params.set("industryId", activeIndustryId);
                    return (
                      <Link
                        key={machine}
                        href={`${FACTORY_ROUTES.parts}?${params.toString()}`}
                        className="inline-flex items-center rounded-xs border border-line-soft bg-paper-elevated px-2.5 py-1 font-mono text-2xs font-medium text-ink-secondary transition-colors hover:border-petrol-600 hover:text-petrol-800"
                      >
                        {machine}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Monthly Confirmed Spend Trend (100% factual) */}
        <div className="rounded-md border border-line bg-paper-raised p-5 shadow-card lg:col-span-5">
          <div className="flex items-start justify-between gap-2 border-b border-line-soft pb-3.5">
            <div>
              <p className="spec-label">Confirmed history</p>
              <h2 className="mt-0.5 font-display text-2xl font-bold leading-tight text-ink">
                Monthly procurement spend
              </h2>
            </div>
            <Badge tone="verified" size="sm" marker>
              Verified
            </Badge>
          </div>

          {loading ? (
            <Skeleton className="mt-4 h-44 w-full" />
          ) : analytics && analytics.monthlySpendTrend.length > 0 ? (
            <div className="mt-4 h-44 w-full" role="img" aria-label="Monthly confirmed procurement spend chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.monthlySpendTrend} margin={{ top: 8, right: 4, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-line-soft)" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={{ stroke: "var(--color-line-strong)" }}
                    tick={{ fill: "var(--color-ink-muted)", fontSize: 11, fontFamily: "var(--font-mono)" }}
                  />
                  <YAxis
                    width={52}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatINRCompact(Number(v))}
                    tick={{ fill: "var(--color-ink-muted)", fontSize: 10, fontFamily: "var(--font-mono)" }}
                  />
                  <Tooltip content={<SpendTooltip />} cursor={{ fill: "var(--color-paper-sunk)", opacity: 0.6 }} />
                  <Bar dataKey="value" fill="var(--color-petrol-600)" radius={[2, 2, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="mt-4 flex h-44 items-center justify-center rounded-sm border border-dashed border-line bg-paper px-4 text-center text-xs text-ink-muted">
              Confirmed transaction totals will appear here once requests are accepted.
            </div>
          )}
        </div>
      </section>

      {/* Request Pipeline Summary */}
      {!loading && analytics ? (
        <section
          aria-label="Request pipeline"
          className="rounded-md border border-line bg-paper-raised p-4 shadow-card sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div>
              <p className="spec-label">Request pipeline</p>
              <h2 className="mt-0.5 font-display text-xl font-bold leading-tight text-ink">
                Procurement status breakdown
              </h2>
            </div>
            <Link
              href={FACTORY_ROUTES.requests}
              className="text-xs font-semibold text-petrol-700 underline-offset-4 hover:underline"
            >
              Open all requests →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {PIPELINE_STATUSES.map((status) => {
              const meta = REQUEST_STATUS_META[status];
              const count = analytics.requestStatusCounts[status] ?? 0;
              return (
                <Link
                  key={status}
                  href={`${FACTORY_ROUTES.requests}?status=${status}`}
                  className="flex flex-col justify-between rounded-sm border border-line-soft bg-paper px-3 py-2.5 transition-colors hover:border-petrol-600 hover:bg-petrol-50/50"
                >
                  <RequestStatusBadge status={status} />
                  <span className="mt-2 font-display text-2xl font-bold leading-none text-ink">
                    {formatNumber(count)}
                  </span>
                  <span className="mt-1 truncate text-2xs text-ink-muted">{meta.description}</span>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Bottom 2-column grid: Recent Activity + AI Reorder Alerts */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Recent requests */}
          <div className="rounded-md border border-line bg-paper-raised shadow-card">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
              <div>
                <p className="spec-label">Active sourcing</p>
                <h2 className="mt-0.5 font-display text-xl font-bold leading-tight text-ink">
                  Recent requests
                </h2>
              </div>
              <Link
                href={FACTORY_ROUTES.requests}
                className="text-xs font-semibold text-petrol-700 underline-offset-4 hover:underline"
              >
                View all
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3 p-4 sm:p-5">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : !snapshot || snapshot.recentRequests.length === 0 ? (
              <div className="p-4 sm:p-5">
                <EmptyState
                  size="sm"
                  icon={ClipboardList}
                  title="No requests yet"
                  description="Search the spare-parts catalogue and send your first quote request."
                  action={
                    <Button asChild size="sm">
                      <Link href={FACTORY_ROUTES.parts}>Find spare parts</Link>
                    </Button>
                  }
                />
              </div>
            ) : (
              <ul className="divide-y divide-line-soft">
                {snapshot.recentRequests.map((req) => (
                  <li key={req._id}>
                    <Link
                      href={`${FACTORY_ROUTES.requests}?requestId=${encodeURIComponent(req._id)}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-paper-elevated sm:px-5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="part-number text-xs font-semibold text-petrol-700">
                            {req.requestId}
                          </span>
                          <RequestStatusBadge status={req.status} />
                        </div>
                        <p className="mt-1 truncate text-sm font-semibold text-ink">{req.sparePartId.name}</p>
                        <p className="mt-0.5 truncate text-xs text-ink-muted">
                          {req.supplierId.businessName} · Qty {formatNumber(req.quantity)} ·{" "}
                          {formatDate(req.updatedAt)}
                        </p>
                      </div>
                      <ArrowRight size={15} aria-hidden="true" className="shrink-0 text-ink-faint" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Recent confirmed transactions */}
          <div className="rounded-md border border-line bg-paper-raised shadow-card">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
              <div>
                <p className="spec-label">Confirmed ledger</p>
                <h2 className="mt-0.5 font-display text-xl font-bold leading-tight text-ink">
                  Recent transactions
                </h2>
              </div>
              <Link
                href={FACTORY_ROUTES.transactions}
                className="text-xs font-semibold text-petrol-700 underline-offset-4 hover:underline"
              >
                Full history
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3 p-4 sm:p-5">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : !snapshot || snapshot.recentTransactions.length === 0 ? (
              <div className="p-4 sm:p-5">
                <EmptyState
                  size="sm"
                  icon={ReceiptText}
                  title="No confirmed transactions yet"
                  description="Confirmed orders appear automatically once a supplier accepts a request."
                />
              </div>
            ) : (
              <ul className="divide-y divide-line-soft">
                {snapshot.recentTransactions.map((txn) => (
                  <li key={txn._id}>
                    <Link
                      href={`${FACTORY_ROUTES.transactions}?txnId=${encodeURIComponent(txn._id)}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-paper-elevated sm:px-5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="part-number text-xs font-semibold text-ink">{txn.transactionId}</span>
                          <TransactionStatusBadge status={txn.transactionStatus} />
                        </div>
                        <p className="mt-1 truncate text-sm font-semibold text-ink">{txn.sparePartId.name}</p>
                        <p className="mt-0.5 truncate text-xs text-ink-muted">
                          {txn.supplierId.businessName} · {formatDate(txn.transactionDate)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-mono text-sm font-semibold text-ink">
                          {formatINR(txn.totalAmount)}
                        </p>
                        <p className="spec-label mt-0.5">Qty {formatNumber(txn.quantity)}</p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right column: AI Reorder Recommendations (explicitly badged as estimate) */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-md border border-steel-line bg-paper-raised p-4 shadow-card sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line-soft pb-3.5">
              <div>
                <p className="spec-label flex items-center gap-1.5 text-steel">
                  <Sparkles size={12} aria-hidden="true" />
                  SpareLink Intelligence
                </p>
                <h2 className="mt-0.5 font-display text-xl font-bold leading-tight text-ink">
                  Reorder recommendations
                </h2>
              </div>
              <Badge tone="info" size="sm">
                AI Estimate
              </Badge>
            </div>

            {loading ? (
              <div className="mt-4 space-y-3">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            ) : !snapshot?.reorder ? (
              <p className="mt-4 text-xs text-ink-muted">
                Reorder estimates are unavailable right now. Check SpareLink Intelligence once transactions are recorded.
              </p>
            ) : !snapshot.reorder.hasSufficientData || snapshot.reorder.data.length === 0 ? (
              <div className="mt-4 rounded-sm border border-dashed border-line-strong bg-paper p-4">
                <p className="text-sm font-semibold text-ink">Insufficient purchase history for estimates</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  SpareLink Intelligence requires at least{" "}
                  <span className="font-mono font-semibold text-ink">
                    {snapshot.reorder.minimumTransactionsRequired}
                  </span>{" "}
                  confirmed transactions per spare part before generating a reorder window.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {snapshot.reorder.data.slice(0, 3).map((rec) => {
                  const urgent = rec.prediction.daysUntilReorder <= 10;
                  return (
                    <div
                      key={rec.sparePart._id}
                      className={cn(
                        "rounded-sm border p-3.5",
                        urgent ? "border-signal-line bg-signal-soft/45" : "border-line bg-paper",
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="part-number text-2xs font-semibold text-ink-muted">
                          {rec.sparePart.partNumber}
                        </span>
                        <Badge tone={urgent ? "signal" : "info"} size="sm" marker={urgent}>
                          {formatRelativeDays(rec.prediction.predictedReorderDate)}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-ink">{rec.sparePart.name}</p>
                      <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{rec.explanation}</p>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-2 text-2xs text-ink-muted">
                        <span className="font-mono">
                          Est. {rec.prediction.predictedQuantityRange.expected} units (
                          {rec.prediction.predictedQuantityRange.min}–{rec.prediction.predictedQuantityRange.max})
                        </span>
                        <span className="font-mono font-semibold text-ink">
                          {formatMoney(rec.prediction.estimatedExpenditure)}
                        </span>
                      </div>
                    </div>
                  );
                })}

                <p className="flex items-start gap-2 rounded-sm border border-steel-line bg-steel-soft px-3 py-2 text-xs leading-relaxed text-steel">
                  <Info size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <span>
                    <strong>AI Estimate — Not a Guaranteed Order.</strong> Estimates derive from historical purchase intervals.
                  </span>
                </p>
              </div>
            )}

            <div className="mt-4 flex items-center justify-between border-t border-line-soft pt-3">
              <Button asChild variant="secondary" size="sm" fullWidth>
                <Link href={`${FACTORY_ROUTES.parts}?q=${encodeURIComponent(snapshot?.reorder?.data[0]?.sparePart.partNumber ?? "")}`}>
                  Source recommended parts
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>

          {/* Saved suppliers quick widget */}
          {!loading && snapshot && snapshot.savedSuppliers.length > 0 ? (
            <div className="rounded-md border border-line bg-paper-raised p-4 shadow-card sm:p-5">
              <div className="flex items-center justify-between gap-2 border-b border-line-soft pb-3">
                <div className="flex items-center gap-2">
                  <Bookmark size={14} aria-hidden="true" className="text-petrol-700" />
                  <h2 className="font-display text-lg font-bold text-ink">Shortlisted suppliers</h2>
                </div>
                <Link
                  href={FACTORY_ROUTES.savedSuppliers}
                  className="text-xs font-semibold text-petrol-700 underline-offset-4 hover:underline"
                >
                  Manage
                </Link>
              </div>
              <ul className="mt-3 divide-y divide-line-soft">
                {snapshot.savedSuppliers.slice(0, 4).map((entry) => (
                  <li key={entry._id} className="flex items-center justify-between gap-2 py-2 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">{entry.supplier.businessName}</p>
                      <p className="truncate text-ink-muted">
                        {[entry.supplier.city, entry.supplier.state].filter(Boolean).join(", ")}
                      </p>
                    </div>
                    <Link
                      href={`${FACTORY_ROUTES.suppliers}?search=${encodeURIComponent(entry.supplier.businessName)}`}
                      className="shrink-0 font-medium text-petrol-700 hover:underline"
                    >
                      Inspect
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
