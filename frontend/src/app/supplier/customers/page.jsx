"use client";
import * as React from "react";
import { Badge } from "@/components/common/Badge";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { SupplierPageHeader } from "@/components/supplier/SupplierPageHeader";
import { formatDate, formatMoney, formatNumber } from "@/lib/formatters";
import { analyticsService } from "@/services/analytics.service";
export default function SupplierCustomersPage() {
    const [customers, setCustomers] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);
    React.useEffect(() => {
        const controller = new AbortController();
        analyticsService
            .getSupplierAnalytics({ signal: controller.signal })
            .then((res) => setCustomers(res.customers))
            .catch((err) => {
            if (controller.signal.aborted)
                return;
            setError(err instanceof Error ? err.message : "Failed to load customers.");
        })
            .finally(() => {
            if (!controller.signal.aborted)
                setLoading(false);
        });
        return () => controller.abort();
    }, []);
    return (<div className="space-y-5">
      <SupplierPageHeader title="Customers" description="Factories that have submitted procurement requests or completed confirmed orders with your business."/>

      {loading ? (<Skeleton className="h-56 w-full"/>) : error ? (<EmptyState title="Unable to load customers" description={error}/>) : customers.length === 0 ? (<EmptyState title="No factory customers yet" description="Factories appear here once they send you a request or confirm an order."/>) : (<div className="overflow-x-auto rounded-md border border-line bg-paper-raised">
          <table className="w-full min-w-[42rem] text-left text-sm">
            <thead className="border-b border-line bg-paper text-2xs uppercase tracking-[0.06em] text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-mono">Factory</th>
                <th className="px-4 py-3 font-mono">Industries</th>
                <th className="px-4 py-3 font-mono">Requests</th>
                <th className="px-4 py-3 font-mono">Confirmed</th>
                <th className="px-4 py-3 font-mono">Revenue</th>
                <th className="px-4 py-3 font-mono">Last Order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {customers.map((c) => (<tr key={c.factoryId}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-ink">{c.companyName}</p>
                    <p className="text-xs text-ink-muted">{c.city || "—"}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {c.industries.slice(0, 2).map((ind) => (<Badge key={ind} tone="neutral" size="sm" mono={false}>
                          {ind}
                        </Badge>))}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{formatNumber(c.requestCount)}</td>
                  <td className="px-4 py-3 font-mono text-xs">{formatNumber(c.confirmedTransactions)}</td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-ink">
                    {formatMoney(c.totalRevenue)}
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-muted">
                    {c.lastOrderDate ? formatDate(c.lastOrderDate) : "—"}
                  </td>
                </tr>))}
            </tbody>
          </table>
        </div>)}
    </div>);
}
