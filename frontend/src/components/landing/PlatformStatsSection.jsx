"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/common/Button";
import { AUTH_ROUTES, PUBLIC_ROUTES } from "@/constants/routes";
import { formatNumber } from "@/lib/formatters";
import { industryService } from "@/services/industry.service";
export function PlatformStatsSection() {
    const [stats, setStats] = React.useState(null);
    const [loading, setLoading] = React.useState(true);
    React.useEffect(() => {
        const controller = new AbortController();
        industryService
            .getPlatformStats({ signal: controller.signal })
            .then((data) => setStats(data))
            .catch(() => setStats(null))
            .finally(() => setLoading(false));
        return () => controller.abort();
    }, []);
    const items = stats
        ? [
            {
                label: "Industry verticals",
                value: formatNumber(stats.totalIndustries),
                hint: "Active classifications",
            },
            {
                label: "Suppliers on network",
                value: formatNumber(stats.totalSuppliers),
                hint: `${formatNumber(stats.verifiedSuppliers)} verified`,
            },
            {
                label: "Active spare parts",
                value: formatNumber(stats.totalActiveParts),
                hint: "Live catalogue listings",
            },
            {
                label: "Confirmed transactions",
                value: formatNumber(stats.totalConfirmedTransactions),
                hint: stats.totalCities ? `Across ${formatNumber(stats.totalCities)} cities` : "Recorded orders",
            },
        ]
        : [];
    return (<section aria-labelledby="platform-stats-heading" className="border-b border-line bg-paper">
      <div className="mx-auto max-w-shell px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
          <div>
            <p className="spec-label text-petrol-700">Live platform snapshot</p>
            <h2 id="platform-stats-heading" className="mt-1.5 text-display-sm text-ink">
              Real numbers from the SpareLink database.
            </h2>
          </div>
          <Button asChild variant="secondary" size="sm">
            <Link href={PUBLIC_ROUTES.parts}>
              Browse live inventory
              <ArrowRight size={14} aria-hidden="true"/>
            </Link>
          </Button>
        </div>

        {loading ? (<div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line lg:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (<div key={idx} className="bg-paper-raised p-6">
                <div className="h-3 w-24 animate-skeleton rounded-xs bg-paper-sunk"/>
                <div className="mt-3 h-8 w-16 animate-skeleton rounded-xs bg-paper-sunk"/>
              </div>))}
          </div>) : stats ? (<dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line lg:grid-cols-4">
            {items.map((item) => (<div key={item.label} className="bg-paper-raised px-5 py-6">
                <dt className="spec-label">{item.label}</dt>
                <dd className="mt-2 font-display text-kpi font-bold text-ink">{item.value}</dd>
                <dd className="mt-1.5 text-xs text-ink-muted">{item.hint}</dd>
              </div>))}
          </dl>) : (<p className="mt-6 rounded-md border border-dashed border-line-strong bg-paper-raised px-4 py-5 text-sm text-ink-muted">
            Live platform counts appear here once the SpareLink API is connected.
          </p>)}

        <div className="mt-12 rounded-lg border border-petrol-800 bg-blueprint px-6 py-10 text-center text-blueprint-ink blueprint-grid-dark sm:px-10">
          <p className="font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-blueprint-line">
            Ready to reduce downtime?
          </p>
          <h3 className="mx-auto mt-2.5 max-w-2xl font-display text-display-sm font-bold text-paper-raised sm:text-display-md">
            Start discovering verified spare parts for your industry today.
          </h3>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-blueprint-ink/80">
            Create a factory workspace to source spares and forecast demand, or list your specialised
            inventory as a supplier.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild variant="primary" size="lg">
              <Link href={AUTH_ROUTES.registerFactory}>
                Create factory account
                <ArrowRight size={16} aria-hidden="true"/>
              </Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link href={AUTH_ROUTES.registerSupplier}>Join as supplier</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>);
}
