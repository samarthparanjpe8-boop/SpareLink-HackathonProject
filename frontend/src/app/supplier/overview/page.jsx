"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, PackagePlus } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { SupplierPageHeader } from "@/components/supplier/SupplierPageHeader";
import { SUPPLIER_ROUTES } from "@/constants/routes";
import { formatMoney, formatNumber } from "@/lib/formatters";
import { analyticsService } from "@/services/analytics.service";
export default function SupplierOverviewPage() {
    const [data, setData] = React.useState(null);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);
    React.useEffect(() => {
        const controller = new AbortController();
        analyticsService
            .getSupplierAnalytics({ signal: controller.signal })
            .then(setData)
            .catch((err) => {
            if (controller.signal.aborted)
                return;
            setError(err instanceof Error ? err.message : "Failed to load supplier overview.");
        })
            .finally(() => {
            if (!controller.signal.aborted)
                setLoading(false);
        });
        return () => controller.abort();
    }, []);
    return (<div className="space-y-6">
      <SupplierPageHeader title="Overview" description="Live summary of your inventory health, incoming procurement requests, confirmed sales and industry-wise demand." actions={<Button asChild variant="primary" size="sm">
            <Link href={SUPPLIER_ROUTES.addProduct}>
              <PackagePlus size={14} aria-hidden="true"/>
              Add product
            </Link>
          </Button>}/>

      {loading ? (<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (<Skeleton key={i} className="h-24 w-full"/>))}
        </div>) : error || !data ? (<EmptyState title="Unable to load overview" description={error ?? "Supplier analytics are unavailable right now."} action={<Button variant="secondary" size="sm" onClick={() => window.location.reload()}>Reload</Button>}/>) : (<>
          <dl className="grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-paper-raised p-4">
              <dt className="spec-label">Total listings</dt>
              <dd className="mt-1.5 font-display text-kpi font-bold text-ink">{formatNumber(data.totalListings)}</dd>
            </div>
            <div className="bg-paper-raised p-4">
              <dt className="spec-label">Active products</dt>
              <dd className="mt-1.5 font-display text-kpi font-bold text-ink">{formatNumber(data.activeProducts)}</dd>
            </div>
            <div className="bg-paper-raised p-4">
              <dt className="spec-label">Low-stock alerts</dt>
              <dd className={`mt-1.5 font-display text-kpi font-bold ${data.lowStockProducts > 0 ? "text-signal" : "text-ink"}`}>
                {formatNumber(data.lowStockProducts)}
              </dd>
            </div>
            <div className="bg-paper-raised p-4">
              <dt className="spec-label">Incoming requests</dt>
              <dd className="mt-1.5 font-display text-kpi font-bold text-ink">{formatNumber(data.pendingRequests)}</dd>
            </div>
            <div className="bg-paper-raised p-4">
              <dt className="spec-label">Accepted orders</dt>
              <dd className="mt-1.5 font-display text-kpi font-bold text-ink">{formatNumber(data.acceptedRequests)}</dd>
            </div>
            <div className="bg-paper-raised p-4">
              <dt className="spec-label">Confirmed transactions</dt>
              <dd className="mt-1.5 font-display text-kpi font-bold text-ink">{formatNumber(data.confirmedTransactions)}</dd>
            </div>
            <div className="bg-paper-raised p-4">
              <dt className="spec-label">Confirmed revenue</dt>
              <dd className="mt-1.5 font-display text-kpi font-bold text-ink">{formatMoney(data.totalRevenue)}</dd>
            </div>
            <div className="bg-paper-raised p-4">
              <dt className="spec-label">Active customers</dt>
              <dd className="mt-1.5 font-display text-kpi font-bold text-ink">{formatNumber(data.customers.length)}</dd>
            </div>
          </dl>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-md border border-line bg-paper-raised p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="spec-label text-petrol-700">Confirmed demand</p>
                  <h2 className="font-display text-xl font-bold text-ink">Industry-wise revenue</h2>
                </div>
                <Link href={SUPPLIER_ROUTES.analytics} className="inline-flex items-center gap-1 text-xs font-semibold text-petrol-700 hover:underline">
                  Analytics <ArrowRight size={12}/>
                </Link>
              </div>
              {data.demandByIndustry.length === 0 ? (<p className="py-10 text-sm text-ink-muted">No confirmed sales recorded yet.</p>) : (<div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.demandByIndustry}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-line-soft)"/>
                      <XAxis dataKey="label" tick={{ fontSize: 10, fill: "var(--color-ink-muted)" }}/>
                      <YAxis tick={{ fontSize: 11, fill: "var(--color-ink-muted)" }}/>
                      <Tooltip />
                      <Bar dataKey="value" name="Revenue (INR)" fill="var(--color-petrol-600)" radius={[3, 3, 0, 0]}/>
                    </BarChart>
                  </ResponsiveContainer>
                </div>)}
            </section>

            <section className="rounded-md border border-line bg-paper-raised p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="spec-label text-petrol-700">Demand signals</p>
                  <h2 className="font-display text-xl font-bold text-ink">Most requested components</h2>
                </div>
                <Link href={SUPPLIER_ROUTES.requests} className="inline-flex items-center gap-1 text-xs font-semibold text-petrol-700 hover:underline">
                  Requests <ArrowRight size={12}/>
                </Link>
              </div>
              {data.mostRequestedParts.length === 0 ? (<p className="py-10 text-sm text-ink-muted">No incoming requests yet.</p>) : (<ul className="divide-y divide-line-soft">
                  {data.mostRequestedParts.slice(0, 6).map((part) => (<li key={part.sparePartId} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">{part.name}</p>
                        <p className="part-number text-2xs text-ink-muted">{part.partNumber}</p>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-semibold text-petrol-800">
                        {part.orders} req · {part.quantity} qty
                      </span>
                    </li>))}
                </ul>)}
            </section>
          </div>
        </>)}
    </div>);
}
