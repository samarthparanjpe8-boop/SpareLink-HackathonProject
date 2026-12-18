"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/common/Button";
import { INDUSTRIES, INDUSTRY_BY_SLUG } from "@/constants/industries";
import { PUBLIC_ROUTES } from "@/constants/routes";
import { resolveIcon } from "@/lib/iconMap";
import { cn } from "@/lib/utils";

import { SectionHeader } from "./SectionHeader";

/**
 * Landing section 4 (Industry Selection Preview): an interactive grid of the
 * ten supported verticals. Choosing a card previews its subcategories,
 * machinery and component counts; the preview panel links to /industries/:slug.
 */
export function IndustryPreviewSection() {
  const [selectedSlug, setSelectedSlug] = React.useState<string>(INDUSTRIES[0].slug);
  const selected = INDUSTRY_BY_SLUG[selectedSlug] ?? INDUSTRIES[0];
  const machineryPreview = selected.relevantMachinery.slice(0, 5);
  const remainingMachinery = selected.relevantMachinery.length - machineryPreview.length;

  return (
    <section aria-labelledby="industries-preview-heading" className="border-b border-line bg-paper">
      <div className="mx-auto max-w-shell px-4 py-14 sm:px-6 lg:px-8 lg:py-18">
        <SectionHeader
          title={
            <span id="industries-preview-heading">Ten industry verticals, each with its own catalogue.</span>
          }
          description="Pick a vertical to preview its subcategories and machinery. Every industry carries its own spare-part categories, machinery list and specialist suppliers."
          action={
            <Button asChild variant="secondary" size="sm">
              <Link href={PUBLIC_ROUTES.industries}>
                All industries
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </Button>
          }
        />

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div
            role="group"
            aria-label="Select an industry to preview"
            className="grid content-start gap-2 sm:grid-cols-2 lg:col-span-7"
          >
            {INDUSTRIES.map((seed) => {
              const active = seed.slug === selectedSlug;
              return (
                <button
                  key={seed.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedSlug(seed.slug)}
                  className={cn(
                    "flex items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-colors",
                    active
                      ? "border-petrol-600 bg-paper-elevated shadow-card"
                      : "border-line bg-paper-raised hover:border-line-strong hover:bg-paper-elevated",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-sm border",
                      active
                        ? "border-petrol-700 bg-petrol-700 text-paper-raised"
                        : "border-line bg-paper text-petrol-700",
                    )}
                  >
                    {React.createElement(resolveIcon(seed.icon), { size: 17 })}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block truncate text-sm font-semibold",
                        active ? "text-petrol-900" : "text-ink",
                      )}
                    >
                      {seed.shortName}
                    </span>
                    <span className="spec-label mt-0.5 block truncate">
                      {seed.code} · {seed.relevantMachinery.length} machinery ·{" "}
                      {seed.componentCategories.length} categories
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-5">
            <div
              aria-live="polite"
              className="flex h-full flex-col overflow-hidden rounded-lg border border-line-strong bg-paper-elevated shadow-raised"
            >
              <div className="flex items-start gap-4 border-b border-line p-5 sm:p-6">
                <span
                  aria-hidden="true"
                  className="blueprint-grid flex size-12 shrink-0 items-center justify-center rounded-md border border-line-strong bg-paper text-petrol-700"
                >
                  {React.createElement(resolveIcon(selected.icon), { size: 22 })}
                </span>
                <div className="min-w-0">
                  <p className="spec-label">Industry {selected.code}</p>
                  <h3 className="mt-1 font-display text-2xl font-bold leading-tight text-ink">
                    {selected.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{selected.description}</p>
                </div>
              </div>

              <div className="space-y-4 p-5 sm:p-6">
                <div>
                  <p className="spec-label">Subcategories</p>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {selected.subcategories.map((item) => (
                      <li
                        key={item}
                        className="rounded-xs border border-line-soft bg-paper px-2 py-0.5 text-xs leading-5 text-ink-secondary"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="spec-label">Core machinery</p>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {machineryPreview.map((item) => (
                      <li
                        key={item}
                        className="rounded-xs border border-line bg-paper-raised px-2 py-0.5 font-mono text-2xs leading-5 text-ink-secondary"
                      >
                        {item}
                      </li>
                    ))}
                    {remainingMachinery > 0 ? (
                      <li className="rounded-xs border border-dashed border-line-strong px-2 py-0.5 font-mono text-2xs leading-5 text-ink-muted">
                        +{remainingMachinery} more
                      </li>
                    ) : null}
                  </ul>
                </div>
              </div>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line bg-paper px-5 py-4 sm:px-6">
                <p className="spec-label">
                  {selected.relevantMachinery.length} machinery · {selected.componentCategories.length}{" "}
                  component categories
                </p>
                <Button asChild variant="primary" size="sm">
                  <Link href={PUBLIC_ROUTES.industryDetail(selected.slug)}>
                    Explore {selected.shortName}
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
