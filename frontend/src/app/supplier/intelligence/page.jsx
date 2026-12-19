"use client";
import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Clock } from "lucide-react";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { DemandForecastChart, ForecastDisclaimerBanner, InsufficientDataCard, } from "@/components/intelligence/IntelligencePrimitives";
import { SupplierPageHeader } from "@/components/supplier/SupplierPageHeader";
import { SUPPLIER_ROUTES } from "@/constants/routes";
import { aiService } from "@/services/ai.service";
export default function SupplierIntelligencePage() {
    const [insights, setInsights] = React.useState(null);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);
    React.useEffect(() => {
        const controller = new AbortController();
        aiService
            .getSupplierInsights({}, { signal: controller.signal })
            .then((res) => setInsights(res.data))
            .catch((err) => {
            if (controller.signal.aborted)
                return;
            setError(err instanceof Error ? err.message : "Failed to load supplier demand intelligence.");
        })
            .finally(() => {
            if (!controller.signal.aborted)
                setLoading(false);
        });
        return () => controller.abort();
    }, []);
    return (<div className="space-y-6">
      <SupplierPageHeader title="SpareLink Intelligence" description="Supplier-side sales demand predictions, potential stockout risks and slow-moving inventory analysis." actions={<Button asChild variant="secondary" size="sm">
            <Link href={SUPPLIER_ROUTES.inventory}>Manage inventory</Link>
          </Button>}/>

      <ForecastDisclaimerBanner />

      {loading ? (<div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-44 w-full"/>
          <Skeleton className="h-44 w-full"/>
        </div>) : error || !insights ? (<EmptyState title="Intelligence unavailable" description={error ?? "Unable to compute supplier insights."}/>) : (<>
          <p className="rounded-md border border-line bg-paper-raised px-4 py-3 text-sm text-ink-secondary">
            {insights.aiSummary}
          </p>

          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle size={17} className="text-signal" aria-hidden="true"/>
              <h2 className="font-display text-2xl font-bold text-ink">
                Stockout &amp; restock alerts ({insights.restockAlerts.length})
              </h2>
            </div>
            {insights.restockAlerts.length === 0 ? (<p className="rounded-md border border-line bg-paper-raised px-4 py-5 text-sm text-ink-muted">
                No immediate stockout risks detected across your active catalogue.
              </p>) : (<div className="grid gap-3 md:grid-cols-2">
                {insights.restockAlerts.map((alert) => (<article key={alert.sparePart._id} className="rounded-md border border-signal-line bg-signal-soft/45 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-ink">{alert.sparePart.name}</p>
                        <p className="part-number text-xs text-ink-muted">{alert.sparePart.partNumber}</p>
                      </div>
                      <Badge tone={alert.urgency === "high" ? "danger" : "amber"} size="sm">
                        {alert.urgency} risk
                      </Badge>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-ink-secondary">{alert.message}</p>
                  </article>))}
              </div>)}
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Clock size={17} className="text-ink-muted" aria-hidden="true"/>
              <h2 className="font-display text-2xl font-bold text-ink">
                Slow-moving SKUs — zero sales in 90 days ({insights.slowMovingSkus.length})
              </h2>
            </div>
            {insights.slowMovingSkus.length === 0 ? (<p className="rounded-md border border-line bg-paper-raised px-4 py-5 text-sm text-ink-muted">
                All active SKUs recorded sales in the last 90 days.
              </p>) : (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {insights.slowMovingSkus.slice(0, 9).map((sku) => (<div key={sku.sparePart._id} className="rounded-md border border-line bg-paper-raised p-4">
                    <p className="truncate text-sm font-semibold text-ink">{sku.sparePart.name}</p>
                    <p className="part-number text-xs text-ink-muted">{sku.sparePart.partNumber}</p>
                    <p className="mt-2 text-xs text-ink-secondary">
                      On hand: <span className="font-mono font-semibold">{sku.stockOnHand}</span> units · {sku.sparePart.componentCategory}
                    </p>
                  </div>))}
              </div>)}
          </section>

          {insights.forecasts.length > 0 ? (<section className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-ink">Predicted SKU demand (confirmed sales history)</h2>
              <div className="grid gap-4 lg:grid-cols-2">
                {insights.forecasts.slice(0, 4).map((series) => (<DemandForecastChart key={series.sparePartId} series={series}/>))}
              </div>
            </section>) : null}

          {insights.insufficientParts.length > 0 ? (<section className="space-y-3">
              <h2 className="font-display text-xl font-bold text-ink">
                SKUs awaiting more sales history ({insights.insufficientParts.length})
              </h2>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {insights.insufficientParts.slice(0, 6).map((series) => (<InsufficientDataCard key={series.sparePartId} series={series}/>))}
              </div>
            </section>) : null}
        </>)}
    </div>);
}
