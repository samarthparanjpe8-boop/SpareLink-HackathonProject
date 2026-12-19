"use client";
import * as React from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, Info, TrendingUp } from "lucide-react";
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, } from "recharts";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { FACTORY_ROUTES } from "@/constants/routes";
import { formatDate, formatMoney } from "@/lib/formatters";
export function ForecastDisclaimerBanner({ className }) {
    return (<div role="note" className={`flex items-start gap-2.5 rounded-md border border-steel-line bg-steel-soft px-3.5 py-2.5 text-xs leading-relaxed text-steel ${className ?? ""}`}>
      <Info size={15} aria-hidden="true" className="mt-0.5 shrink-0"/>
      <p>
        <strong className="font-semibold">Actuals vs AI Estimates:</strong> Solid charts show{" "}
        <strong>confirmed historical transactions</strong>. Dashed series and uncertainty bands are{" "}
        <strong>statistical model estimates</strong> — never guaranteed future orders.
      </p>
    </div>);
}
export function ConfidenceBadge({ level }) {
    if (level === "high")
        return <Badge tone="verified" size="sm">High confidence</Badge>;
    if (level === "medium")
        return <Badge tone="info" size="sm">Medium confidence</Badge>;
    if (level === "low")
        return <Badge tone="amber" size="sm">Low confidence</Badge>;
    return <Badge tone="neutral" size="sm">Insufficient data</Badge>;
}
export function InsufficientDataCard({ series }) {
    const missing = Math.max(1, series.requiredTransactions - series.transactionCount);
    return (<div className="rounded-md border border-dashed border-line-strong bg-paper p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">{series.sparePart.name}</p>
          {series.sparePart.partNumber ? (<p className="part-number text-xs text-ink-muted">{series.sparePart.partNumber}</p>) : null}
        </div>
        <ConfidenceBadge level="insufficient_data"/>
      </div>
      <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-ink-secondary">
        <AlertCircle size={13} aria-hidden="true" className="mt-0.5 shrink-0 text-ink-faint"/>
        <span>
          {series.transactionCount} of {series.requiredTransactions} confirmed transaction(s) on
          record. Record {missing} more confirmed transaction(s) before generating a reorder
          estimate.
        </span>
      </p>
    </div>);
}
export function DemandForecastChart({ series }) {
    const data = series.series.map((p) => {
        const low = typeof p.lower === "number" ? p.lower : null;
        const high = typeof p.upper === "number" ? p.upper : null;
        return {
            label: p.label,
            actual: p.actual,
            predicted: p.predicted,
            lower: low,
            upper: high,
            bandBase: low,
            bandSpan: low !== null && high !== null ? Math.max(0, high - low) : null,
        };
    });
    return (<div className="rounded-md border border-line bg-paper-elevated p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="spec-label">Model {series.modelVersion} · {series.transactionCount} confirmed orders</p>
          <h3 className="mt-1 font-display text-xl font-bold text-ink">{series.sparePart.name}</h3>
          {series.sparePart.partNumber ? (<p className="part-number text-xs text-ink-muted">{series.sparePart.partNumber}</p>) : null}
        </div>
        <ConfidenceBadge level={series.confidence}/>
      </div>

      <div className="my-3 flex flex-wrap items-center gap-4 border-y border-line-soft py-2 text-2xs text-ink-secondary">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-pill bg-petrol-600"/>
          Confirmed history
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 border-t-2 border-dashed border-steel"/>
          AI estimate
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-xs border border-steel-line bg-steel-line/45"/>
          Min–Max band
        </span>
      </div>

      {data.length > 0 ? (<div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-line-soft)"/>
              <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "var(--color-line-strong)" }} tick={{ fill: "var(--color-ink-muted)", fontSize: 10, fontFamily: "var(--font-mono)" }}/>
              <YAxis width={38} allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--color-ink-muted)", fontSize: 10, fontFamily: "var(--font-mono)" }}/>
              <Tooltip contentStyle={{
                backgroundColor: "var(--color-paper-elevated)",
                border: "1px solid var(--color-line-strong)",
                borderRadius: "6px",
                fontSize: "12px",
            }}/>
              <Area type="monotone" dataKey="bandBase" stackId="b" stroke="none" fill="transparent" isAnimationActive={false}/>
              <Area type="monotone" dataKey="bandSpan" stackId="b" stroke="none" fill="var(--color-steel-line)" fillOpacity={0.4} isAnimationActive={false}/>
              <Line type="monotone" dataKey="actual" name="Actual qty" stroke="var(--color-petrol-600)" strokeWidth={2.2} dot={{ r: 3 }} connectNulls={false} isAnimationActive={false}/>
              <Line type="monotone" dataKey="predicted" name="AI Estimate" stroke="var(--color-steel)" strokeWidth={2} strokeDasharray="6 4" dot={{ r: 3 }} connectNulls={false} isAnimationActive={false}/>
            </ComposedChart>
          </ResponsiveContainer>
        </div>) : null}

      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line-soft pt-3 text-xs sm:grid-cols-4">
        <div>
          <dt className="spec-label">Est. reorder</dt>
          <dd className="mt-0.5 font-medium text-ink">
            {series.predictedReorderDate ? formatDate(series.predictedReorderDate) : "—"}
          </dd>
        </div>
        <div>
          <dt className="spec-label">Est. quantity</dt>
          <dd className="mt-0.5 font-mono font-medium text-ink">
            {series.predictedQuantity ? `${series.predictedQuantity.min}–${series.predictedQuantity.max}` : "—"}
          </dd>
        </div>
        <div>
          <dt className="spec-label">Avg cycle</dt>
          <dd className="mt-0.5 font-mono text-ink-secondary">
            {series.averageIntervalDays ? `${series.averageIntervalDays} days` : "—"}
          </dd>
        </div>
        <div>
          <dt className="spec-label">Est. spend</dt>
          <dd className="mt-0.5 font-mono font-medium text-ink">
            {typeof series.estimatedExpenditure === "number" ? formatMoney(series.estimatedExpenditure) : "—"}
          </dd>
        </div>
      </dl>
      <p className="mt-2.5 text-2xs text-ink-muted">{series.confidenceNote}</p>
    </div>);
}
export function ReorderRecommendationCard({ rec }) {
    const days = rec.prediction.daysUntilReorder;
    const overdue = days <= 0;
    return (<article className="flex flex-col rounded-md border border-line bg-paper-raised p-4 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-petrol-700">
            <TrendingUp size={13} aria-hidden="true"/>
            <span className="spec-label text-petrol-700">AI estimate</span>
          </div>
          <h3 className="mt-1 text-base font-semibold text-ink">{rec.sparePart.name}</h3>
          {rec.sparePart.partNumber ? (<p className="part-number text-xs text-ink-muted">{rec.sparePart.partNumber}</p>) : null}
        </div>
        <ConfidenceBadge level={rec.prediction.confidence}/>
      </div>

      <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">{rec.explanation}</p>

      <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-line-soft pt-3 text-xs">
        <div>
          <dt className="spec-label">Timing</dt>
          <dd className={`mt-0.5 font-medium ${overdue ? "text-signal" : "text-ink"}`}>
            {overdue ? "Due / overdue" : `~${days} days`}
          </dd>
        </div>
        <div>
          <dt className="spec-label">Est. range</dt>
          <dd className="mt-0.5 font-mono text-ink">
            {rec.prediction.predictedQuantityRange.min}–{rec.prediction.predictedQuantityRange.max}
          </dd>
        </div>
        <div>
          <dt className="spec-label">Est. cost</dt>
          <dd className="mt-0.5 font-mono text-ink">{formatMoney(rec.prediction.estimatedExpenditure)}</dd>
        </div>
      </dl>

      <div className="mt-auto pt-3.5">
        <Button asChild variant="secondary" size="sm" fullWidth>
          <Link href={`${FACTORY_ROUTES.parts}?q=${encodeURIComponent(rec.sparePart.partNumber || rec.sparePart.name)}`}>
            Find matching suppliers
            <ArrowRight size={13} aria-hidden="true"/>
          </Link>
        </Button>
      </div>
    </article>);
}
