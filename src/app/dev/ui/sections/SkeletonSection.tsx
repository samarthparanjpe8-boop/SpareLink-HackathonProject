"use client";

import * as React from "react";

import { SkeletonLoader, type SkeletonVariant } from "@/components/common";
import { cn } from "@/lib/utils";

import { Panel, Section } from "../bench-ui";

const VARIANTS: readonly { value: SkeletonVariant; label: string }[] = [
  { value: "text", label: "text" },
  { value: "card", label: "card" },
  { value: "list", label: "list" },
  { value: "table", label: "table" },
  { value: "kpi", label: "kpi" },
  { value: "chart", label: "chart" },
  { value: "form", label: "form" },
];

const COUNTS: Partial<Record<SkeletonVariant, number>> = {
  card: 3,
  list: 4,
  kpi: 4,
  form: 3,
};

export function SkeletonSection() {
  const [variant, setVariant] = React.useState<SkeletonVariant>("table");
  const code = variant === "table" ? "<SkeletonLoader variant=\"table\" lines={4} columns={5} />" : "<SkeletonLoader variant=\"" + variant + "\" />";

  return (
    <Section
      id="skeleton"
      index="11"
      title="SkeletonLoader"
      summary="7 shapes · role=status · prefers-reduced-motion aware"
    >
      <Panel title="Shape preview" note="Pick a variant to preview the loading placeholder">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Skeleton variant">
          {VARIANTS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={variant === item.value}
              onClick={() => setVariant(item.value)}
              className={cn(
                "part-number rounded-sm border px-2.5 py-1 text-2xs font-medium transition-colors",
                variant === item.value
                  ? "border-petrol-700 bg-petrol-600 text-paper-raised"
                  : "border-line-strong bg-paper-raised text-ink-secondary hover:border-ink hover:text-ink",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-4 rounded-md border border-line bg-paper p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <span className="part-number break-all text-xs text-ink-secondary">{code}</span>
            <span className="spec-label">role=&quot;status&quot; · aria-busy</span>
          </div>
          <SkeletonLoader
            variant={variant}
            count={COUNTS[variant] ?? 4}
            lines={4}
            columns={5}
            label={`Loading ${variant} preview`}
          />
        </div>

        <p className="mt-4 border-t border-line-soft pt-3 text-xs leading-relaxed text-ink-muted">
          Skeletons mirror the geometry of the content that replaces them so pages do not jump when data
          arrives. The pulse stops under <span className="part-number text-ink-secondary">prefers-reduced-motion</span>.
          Compose the primitives directly —{" "}
          <span className="part-number text-ink-secondary">Skeleton</span> and{" "}
          <span className="part-number text-ink-secondary">SkeletonText</span> — when a page needs a custom
          shape. Full-page views load through route-level loading.tsx files built from these pieces.
        </p>
      </Panel>
    </Section>
  );
}
