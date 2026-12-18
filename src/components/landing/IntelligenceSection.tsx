"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";

interface ForecastDatum {
  month: string;
  actual: number | null;
  estimate: number | null;
  bandBase: number | null;
  bandSpan: number | null;
  lower?: number;
  upper?: number;
}

/** Illustrative preview series — Jan–Jun confirmed actuals, Jul–Sep AI estimate. */
const FORECAST_PREVIEW: readonly ForecastDatum[] = [
  { month: "Jan", actual: 8, estimate: null, bandBase: null, bandSpan: null },
  { month: "Feb", actual: 10, estimate: null, bandBase: null, bandSpan: null },
  { month: "Mar", actual: 9, estimate: null, bandBase: null, bandSpan: null },
  { month: "Apr", actual: 13, estimate: null, bandBase: null, bandSpan: null },
  { month: "May", actual: 12, estimate: null, bandBase: null, bandSpan: null },
  { month: "Jun", actual: 15, estimate: 15, bandBase: 15, bandSpan: 0, lower: 15, upper: 15 },
  { month: "Jul", actual: null, estimate: 16, bandBase: 12, bandSpan: 8, lower: 12, upper: 20 },
  { month: "Aug", actual: null, estimate: 18, bandBase: 12, bandSpan: 12, lower: 12, upper: 24 },
  { month: "Sep", actual: null, estimate: 21, bandBase: 13, bandSpan: 16, lower: 13, upper: 29 },
];

interface ForecastTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: ForecastDatum }>;
}

function ForecastTooltip({ active, payload }: ForecastTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload;
  if (!datum) return null;

  return (
    <div className="rounded-md border border-line-strong bg-paper-elevated px-3 py-2 text-xs shadow-raised">
      <p className="font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-ink-muted">
        {datum.month}
      </p>
      {datum.actual !== null ? (
        <p className="mt-1 font-medium text-ink">Confirmed actual: {datum.actual} units</p>
      ) : null}
      {datum.estimate !== null ? (
        <p className="mt-1 font-medium text-ink">
          {datum.month === "Jun" ? "Forecast origin: " : "AI estimate: "}
          {datum.estimate} units
        </p>
      ) : null}
      {datum.estimate !== null && datum.lower !== undefined && datum.upper !== undefined && datum.upper > datum.lower ? (
        <p className="mt-0.5 text-ink-muted">
          Range {datum.lower}–{datum.upper} · Not a guaranteed order
        </p>
      ) : null}
    </div>
  );
}

const RULES: readonly { label: string; detail: string }[] = [
  {
    label: "Confirmed history",
    detail:
      "Solid lines and bars drawn only from recorded transactions. Historical values are labelled Verified.",
  },
  {
    label: "AI estimate",
    detail:
      "Dashed line inside a shaded uncertainty band. Always stamped “AI Estimate — Not a Guaranteed Order”.",
  },
  {
    label: "Under 3 transactions",
    detail:
      "No forecast is generated. The part shows an insufficient-data card stating how many more confirmed transactions are needed.",
  },
];

const PREVIEW_STATS: readonly { label: string; value: string; hint: string }[] = [
  { label: "Next reorder window", value: "18–26 days", hint: "From the last confirmed order" },
  { label: "Next 3 months", value: "55 units", hint: "Range 37–73 units" },
  { label: "Confidence", value: "Medium", hint: "Moderate variation in history" },
];

/**
 * Landing section 8 (SpareLink Intelligence): preview card that keeps
 * confirmed history (solid, Verified) visually separate from the AI estimate
 * (dashed line, shaded band, explicit disclaimer).
 */
export function IntelligenceSection() {
  return (
    <section
      id="intelligence"
      aria-labelledby="intelligence-heading"
      className="blueprint-grid-dark scroll-mt-16 border-b border-petrol-900 bg-blueprint text-blueprint-ink"
    >
      <div className="mx-auto grid max-w-shell gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-18">
        <div className="flex flex-col justify-center lg:col-span-5">
          <p className="font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-blueprint-line">
            SpareLink Intelligence
          </p>
          <h2
            id="intelligence-heading"
            className="mt-3 text-display-sm text-paper-raised sm:text-display-md"
          >
            Actuals are facts. Forecasts are estimates — and the screen says which is which.
          </h2>
          <p className="mt-4 max-w-lg text-md leading-relaxed text-blueprint-ink/85">
            SpareLink Intelligence computes factual analytics from confirmed transactions and keeps
            every AI demand estimate visually separate. When purchase history is too thin to model,
            it says so instead of guessing.
          </p>

          <dl className="mt-7 border-t border-petrol-700">
            {RULES.map((rule) => (
              <div
                key={rule.label}
                className="grid gap-1 border-b border-petrol-700 py-3.5 sm:grid-cols-[10.5rem_minmax(0,1fr)] sm:gap-4"
              >
                <dt className="font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-paper-raised">
                  {rule.label}
                </dt>
                <dd className="text-sm leading-relaxed text-blueprint-ink/80">{rule.detail}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-7">
            <Button asChild variant="secondary" size="md">
              <Link href="/login?from=%2Ffactory%2Fintelligence">
                Open intelligence workspace
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-lg border border-petrol-700 bg-paper-elevated p-4 text-ink shadow-dialog sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="spec-label">AI Forecast vs Actuals</p>
                <h3 className="mt-1 font-display text-2xl font-bold leading-tight text-ink">
                  Deep Groove Ball Bearing 6205-2RS
                </h3>
                <p className="mt-1 text-xs text-ink-muted">
                  Monthly confirmed quantity · illustrative sample data
                </p>
              </div>
              <Badge tone="outline" size="sm">
                Illustrative preview
              </Badge>
            </div>

            <div className="my-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-line-soft py-2.5 text-xs text-ink-secondary">
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="h-0.5 w-5 rounded-pill bg-petrol-600" />
                Confirmed actuals
                <Badge tone="verified" size="sm" marker>
                  Verified
                </Badge>
              </span>
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="w-5 border-t-2 border-dashed border-steel" />
                AI estimate
              </span>
              <span className="inline-flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-5 rounded-xs border border-steel-line bg-steel-line/45"
                />
                Uncertainty band
              </span>
            </div>

            <div className="h-56 w-full sm:h-64" aria-label="Illustrative forecast chart" role="img">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={[...FORECAST_PREVIEW]} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-line-soft)" />
                  <XAxis
                    dataKey="month"
                    tickLine={false}
                    axisLine={{ stroke: "var(--color-line-strong)" }}
                    tick={{ fill: "var(--color-ink-muted)", fontSize: 11, fontFamily: "var(--font-mono)" }}
                    dy={6}
                  />
                  <YAxis
                    width={40}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                    tick={{ fill: "var(--color-ink-muted)", fontSize: 11, fontFamily: "var(--font-mono)" }}
                  />
                  <Tooltip
                    content={<ForecastTooltip />}
                    cursor={{ stroke: "var(--color-line-strong)", strokeDasharray: "3 3" }}
                  />
                  <ReferenceLine
                    x="Jul"
                    stroke="var(--color-line-strong)"
                    strokeDasharray="2 4"
                    label={{
                      value: "Forecast →",
                      position: "insideTopRight",
                      fill: "var(--color-ink-muted)",
                      fontSize: 10,
                      fontFamily: "var(--font-mono)",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="bandBase"
                    stackId="band"
                    stroke="none"
                    fill="transparent"
                    isAnimationActive={false}
                    activeDot={false}
                    tooltipType="none"
                  />
                  <Area
                    type="monotone"
                    dataKey="bandSpan"
                    stackId="band"
                    stroke="none"
                    fill="var(--color-steel-line)"
                    fillOpacity={0.45}
                    isAnimationActive={false}
                    activeDot={false}
                    tooltipType="none"
                  />
                  <Line
                    type="monotone"
                    dataKey="actual"
                    stroke="var(--color-petrol-600)"
                    strokeWidth={2.25}
                    dot={{ r: 3, fill: "var(--color-petrol-600)", strokeWidth: 0 }}
                    activeDot={{ r: 4 }}
                    isAnimationActive={false}
                    connectNulls={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="estimate"
                    stroke="var(--color-steel)"
                    strokeWidth={2}
                    strokeDasharray="6 4"
                    dot={false}
                    activeDot={{ r: 4 }}
                    isAnimationActive={false}
                    connectNulls={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-3">
              {PREVIEW_STATS.map((stat) => (
                <div key={stat.label} className="bg-paper-raised px-3.5 py-3">
                  <dt className="spec-label">{stat.label}</dt>
                  <dd className="mt-1 font-display text-xl font-bold leading-none text-ink">{stat.value}</dd>
                  <dd className="mt-1 text-2xs leading-snug text-ink-muted">{stat.hint}</dd>
                </div>
              ))}
            </dl>

            <p className="mt-3 flex items-start gap-2 rounded-sm border border-steel-line bg-steel-soft px-3 py-2 text-xs leading-relaxed text-steel">
              <Info size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
              <span>
                <strong className="font-semibold">AI Estimate — Not a Guaranteed Order.</strong>{" "}
                Sample figures shown to illustrate how estimates appear beside verified history.
              </span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
