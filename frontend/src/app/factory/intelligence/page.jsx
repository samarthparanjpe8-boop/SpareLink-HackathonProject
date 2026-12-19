"use client";
import * as React from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { FactoryPageHeader } from "@/components/factory/FactoryPageHeader";
import { DemandForecastChart, ForecastDisclaimerBanner, InsufficientDataCard, ReorderRecommendationCard, } from "@/components/intelligence/IntelligencePrimitives";
import { formatMoney, formatNumber } from "@/lib/formatters";
import { useIndustry } from "@/providers/IndustryProvider";
import { aiService } from "@/services/ai.service";
const PIE_COLORS = ["#0f5557", "#1d6c6d", "#3a8887", "#74aaa4", "#1d4f7a", "#c9420b"];
export default function FactoryIntelligencePage() {
    const { activeIndustry } = useIndustry();
    const [insights, setInsights] = React.useState(null);
    const [recommendations, setRecommendations] = React.useState([]);
    const [industryDemand, setIndustryDemand] = React.useState(null);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);
    React.useEffect(() => {
        const controller = new AbortController();
        const params = activeIndustry ? { industryId: activeIndustry._id } : {};
        Promise.all([
            aiService.getInsights(params, { signal: controller.signal }),
            aiService.getReorderRecommendations(params, { signal: controller.signal }),
            aiService.getIndustryDemand(params, { signal: controller.signal }),
        ])
            .then(([ins, recs, ind]) => {
            if (controller.signal.aborted)
                return;
            setError(null);
            setInsights(ins);
            setRecommendations(recs.data);
            setIndustryDemand(ind);
        })
            .catch((err) => {
            if (controller.signal.aborted)
                return;
            setError(err instanceof Error ? err.message : "Failed to load SpareLink Intelligence.");
        })
            .finally(() => {
            if (!controller.signal.aborted)
                setLoading(false);
        });
        return () => controller.abort();
    }, [activeIndustry]);
    return (<div className="space-y-6">
      <FactoryPageHeader title="SpareLink Intelligence" description="Factual transaction analytics paired with cycle-based AI demand estimates. Predictions are kept visually distinct from verified history."/>

      <ForecastDisclaimerBanner />

      {loading ? (<div className="grid gap-4 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (<Skeleton key={i} className="h-24 w-full"/>))}
        </div>) : error || !insights ? (<EmptyState title="Intelligence unavailable" description={error ?? "Could not fetch procurement intelligence."} action={<Button variant="secondary" size="sm" onClick={() => window.location.reload()}>Reload</Button>}/>) : (<>
          <dl className="grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-paper-raised p-4">
              <dt className="spec-label">Confirmed transactions</dt>
              <dd className="mt-1.5 font-display text-kpi font-bold text-ink">
                {formatNumber(insights.historical.confirmedTransactions)}
              </dd>
            </div>
            <div className="bg-paper-raised p-4">
              <dt className="spec-label">Total expenditure (factual)</dt>
              <dd className="mt-1.5 font-display text-kpi font-bold text-ink">
                {formatMoney(insights.historical.totalValue)}
              </dd>
            </div>
            <div className="bg-paper-raised p-4">
              <dt className="spec-label">Avg order value</dt>
              <dd className="mt-1.5 font-display text-kpi font-bold text-ink">
                {formatMoney(insights.historical.averageOrderValue)}
              </dd>
            </div>
            <div className="bg-paper-raised p-4">
              <dt className="spec-label">Forecast-ready parts</dt>
              <dd className="mt-1.5 font-display text-kpi font-bold text-ink">
                {formatNumber(insights.topForecasts.length)}
              </dd>
            </div>
          </dl>

          <p className="rounded-md border border-line bg-paper-raised px-4 py-3 text-sm text-ink-secondary">
            {insights.aiSummary}
          </p>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-md border border-line bg-paper-raised p-5">
              <p className="spec-label text-petrol-700">Historical actuals</p>
              <h2 className="mt-1 font-display text-xl font-bold text-ink">Monthly purchasing spend</h2>
              {insights.historical.monthlyTrend.length === 0 ? (<p className="mt-6 text-sm text-ink-muted">No confirmed monthly transactions yet.</p>) : (<div className="mt-4 h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={insights.historical.monthlyTrend}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-line-soft)"/>
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--color-ink-muted)" }}/>
                      <YAxis tick={{ fontSize: 11, fill: "var(--color-ink-muted)" }}/>
                      <Tooltip />
                      <Line type="monotone" dataKey="value" name="Spend (INR)" stroke="var(--color-petrol-600)" strokeWidth={2.2}/>
                    </LineChart>
                  </ResponsiveContainer>
                </div>)}
            </section>

            <section className="rounded-md border border-line bg-paper-raised p-5">
              <p className="spec-label text-petrol-700">Historical actuals</p>
              <h2 className="mt-1 font-display text-xl font-bold text-ink">Category spending mix</h2>
              {insights.historical.byCategory.length === 0 ? (<p className="mt-6 text-sm text-ink-muted">No confirmed category spend recorded yet.</p>) : (<div className="mt-4 h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={insights.historical.byCategory} dataKey="value" nameKey="label" outerRadius={80} label>
                        {insights.historical.byCategory.map((entry, idx) => (<Cell key={entry.label} fill={PIE_COLORS[idx % PIE_COLORS.length]}/>))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>)}
            </section>
          </div>

          <section className="space-y-4">
            <div>
              <p className="spec-label text-petrol-700">AI reorder recommendations</p>
              <h2 className="font-display text-2xl font-bold text-ink">Upcoming parts likely to need reordering</h2>
            </div>
            {recommendations.length === 0 ? (<EmptyState title="More confirmed history needed" description={`At least ${insights.minimumTransactionsRequired} confirmed transactions per spare part are required before reorder recommendations are generated.`}/>) : (<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {recommendations.map((rec) => (<ReorderRecommendationCard key={rec.sparePart._id} rec={rec}/>))}
              </div>)}
          </section>

          {insights.topForecasts.length > 0 ? (<section className="space-y-4">
              <div>
                <p className="spec-label text-petrol-700">Predictive analysis</p>
                <h2 className="font-display text-2xl font-bold text-ink">Historical vs estimated demand</h2>
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                {insights.topForecasts.slice(0, 4).map((series) => (<DemandForecastChart key={series.sparePartId} series={series}/>))}
              </div>
            </section>) : null}

          {insights.insufficientParts.length > 0 ? (<section className="space-y-3">
              <h2 className="font-display text-xl font-bold text-ink">
                Parts awaiting more transaction history ({insights.insufficientParts.length})
              </h2>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {insights.insufficientParts.slice(0, 6).map((s) => (<InsufficientDataCard key={s.sparePartId} series={s}/>))}
              </div>
            </section>) : null}

          <section className="rounded-md border border-line bg-paper-raised p-5">
            <p className="spec-label text-petrol-700">Anonymised &amp; privacy-gated</p>
            <h2 className="mt-1 font-display text-xl font-bold text-ink">
              Industry-level demand trends (min {industryDemand?.minimumContributingFactories ?? 3} factories)
            </h2>
            {!industryDemand || industryDemand.data.length === 0 ? (<p className="mt-3 text-sm text-ink-muted">
                Aggregate slices are withheld until at least {industryDemand?.minimumContributingFactories ?? 3} distinct
                factories transact in the same industry category.
              </p>) : (<div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={industryDemand.data.slice(0, 8)}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-line-soft)"/>
                    <XAxis dataKey="category" tick={{ fontSize: 10, fill: "var(--color-ink-muted)" }}/>
                    <YAxis tick={{ fontSize: 11, fill: "var(--color-ink-muted)" }}/>
                    <Tooltip />
                    <Bar dataKey="currentQuarterQuantity" name="Aggregate Qty" fill="var(--color-petrol-600)" radius={[3, 3, 0, 0]}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>)}
          </section>
        </>)}
    </div>);
}
