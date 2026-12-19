"use client";
import * as React from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, } from "recharts";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { SupplierPageHeader } from "@/components/supplier/SupplierPageHeader";
import { formatMoney, formatNumber } from "@/lib/formatters";
import { analyticsService } from "@/services/analytics.service";
const PIE_COLORS = ["#0f5557", "#1d6c6d", "#3a8887", "#74aaa4", "#1d4f7a", "#c9420b"];
export default function SupplierAnalyticsPage() {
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
            setError(err instanceof Error ? err.message : "Failed to load analytics.");
        })
            .finally(() => {
            if (!controller.signal.aborted)
                setLoading(false);
        });
        return () => controller.abort();
    }, []);
    return (<div className="space-y-6">
      <SupplierPageHeader title="Sales & Inventory Analytics" description="100% factual database aggregations from confirmed sales and active inventory. Predictive estimates live in SpareLink Intelligence."/>

      {loading ? (<Skeleton className="h-80 w-full"/>) : error || !data ? (<EmptyState title="Analytics unavailable" description={error ?? ""}/>) : (<>
          <dl className="grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-paper-raised p-4">
              <dt className="spec-label">Stock value on hand</dt>
              <dd className="mt-1.5 font-display text-kpi font-bold text-ink">
                {formatMoney(data.stockMovementSummary.stockValue)}
              </dd>
            </div>
            <div className="bg-paper-raised p-4">
              <dt className="spec-label">In stock SKUs</dt>
              <dd className="mt-1.5 font-display text-kpi font-bold text-verified">
                {formatNumber(data.stockMovementSummary.inStock)}
              </dd>
            </div>
            <div className="bg-paper-raised p-4">
              <dt className="spec-label">Low stock SKUs</dt>
              <dd className="mt-1.5 font-display text-kpi font-bold text-signal">
                {formatNumber(data.stockMovementSummary.lowStock)}
              </dd>
            </div>
            <div className="bg-paper-raised p-4">
              <dt className="spec-label">Out of stock SKUs</dt>
              <dd className="mt-1.5 font-display text-kpi font-bold text-danger">
                {formatNumber(data.stockMovementSummary.outOfStock)}
              </dd>
            </div>
          </dl>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-md border border-line bg-paper-raised p-5">
              <p className="spec-label text-petrol-700">Confirmed revenue trend</p>
              <h2 className="mt-1 font-display text-xl font-bold text-ink">Monthly sales</h2>
              {data.monthlyRevenueTrend.length === 0 ? (<p className="py-10 text-sm text-ink-muted">No confirmed monthly sales yet.</p>) : (<div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.monthlyRevenueTrend}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-line-soft)"/>
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--color-ink-muted)" }}/>
                      <YAxis tick={{ fontSize: 11, fill: "var(--color-ink-muted)" }}/>
                      <Tooltip />
                      <Line type="monotone" dataKey="value" name="Revenue (INR)" stroke="var(--color-petrol-600)" strokeWidth={2.2}/>
                    </LineChart>
                  </ResponsiveContainer>
                </div>)}
            </section>

            <section className="rounded-md border border-line bg-paper-raised p-5">
              <p className="spec-label text-petrol-700">Category breakdown</p>
              <h2 className="mt-1 font-display text-xl font-bold text-ink">Revenue by category</h2>
              {data.revenueByCategory.length === 0 ? (<p className="py-10 text-sm text-ink-muted">No category revenue data yet.</p>) : (<div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={data.revenueByCategory} dataKey="value" nameKey="label" outerRadius={85} label>
                        {data.revenueByCategory.map((entry, idx) => (<Cell key={entry.label} fill={PIE_COLORS[idx % PIE_COLORS.length]}/>))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>)}
            </section>
          </div>

          <section className="rounded-md border border-line bg-paper-raised p-5">
            <p className="spec-label text-petrol-700">Demand distribution</p>
            <h2 className="mt-1 font-display text-xl font-bold text-ink">Revenue by industry vertical</h2>
            {data.demandByIndustry.length === 0 ? (<p className="py-8 text-sm text-ink-muted">No industry demand recorded yet.</p>) : (<div className="mt-4 h-64 w-full">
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
        </>)}
    </div>);
}
