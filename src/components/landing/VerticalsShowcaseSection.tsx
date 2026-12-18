import * as React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { Button } from "@/components/common/Button";
import { INDUSTRIES, type IndustrySeed } from "@/constants/industries";
import { PUBLIC_ROUTES } from "@/constants/routes";
import { resolveIcon } from "@/lib/iconMap";

function previewList(items: readonly string[], limit: number): string {
  const shown = items.slice(0, limit).join(", ");
  const rest = items.length - limit;
  return rest > 0 ? `${shown} +${rest} more` : shown;
}

function VerticalRow({ seed }: { seed: IndustrySeed }) {
  return (
    <li className="border-t border-line first:border-t-0">
      <Link
        href={PUBLIC_ROUTES.industryDetail(seed.slug)}
        className="group grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-start gap-3 px-2 py-4 transition-colors hover:bg-paper-raised sm:gap-4 sm:px-3"
      >
        <span
          aria-hidden="true"
          className="flex size-9 items-center justify-center rounded-sm border border-line bg-paper text-petrol-700 transition-colors group-hover:border-petrol-500 group-hover:bg-petrol-50"
        >
          {React.createElement(resolveIcon(seed.icon), { size: 17 })}
        </span>
        <span className="min-w-0">
          <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="font-mono text-2xs font-semibold tracking-[0.08em] text-ink-faint">
              {seed.code}
            </span>
            <span className="font-display text-xl font-bold leading-tight text-ink group-hover:text-petrol-800">
              {seed.name}
            </span>
          </span>
          <span className="mt-1 block text-sm leading-relaxed text-ink-secondary">
            {seed.description}
          </span>
          <span className="mt-2 block text-xs leading-relaxed text-ink-muted">
            <span className="spec-label mr-1.5">Machinery</span>
            {previewList(seed.relevantMachinery, 3)}
          </span>
          <span className="mt-1 block text-xs leading-relaxed text-ink-muted">
            <span className="spec-label mr-1.5">Parts</span>
            {previewList(seed.componentCategories, 4)}
          </span>
        </span>
        <ArrowUpRight
          size={16}
          aria-hidden="true"
          className="mt-2 shrink-0 text-ink-faint transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-petrol-700"
        />
      </Link>
    </li>
  );
}

/**
 * Landing section 6 (Industry Verticals Showcase): domain depth across the ten
 * verticals — the actual machinery and component categories each one covers.
 */
export function VerticalsShowcaseSection() {
  return (
    <section aria-labelledby="verticals-heading" className="border-b border-line bg-paper">
      <div className="mx-auto max-w-shell px-4 py-14 sm:px-6 lg:px-8 lg:py-18">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-24">
              <h2 id="verticals-heading" className="text-display-sm text-ink">
                Domain depth, vertical by vertical.
              </h2>
              <p className="mt-3 text-md text-ink-secondary">
                Agro processing does not buy the same spares as a pharma cleanroom or an automotive
                press shop. Each vertical carries its own machinery list, subcategories and
                component taxonomy — so search starts from how your plant actually runs.
              </p>
              <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line">
                <div className="bg-paper-raised px-4 py-3">
                  <dt className="spec-label">Verticals</dt>
                  <dd className="mt-1 font-display text-3xl font-bold leading-none text-ink">
                    {INDUSTRIES.length}
                  </dd>
                </div>
                <div className="bg-paper-raised px-4 py-3">
                  <dt className="spec-label">Machinery types mapped</dt>
                  <dd className="mt-1 font-display text-3xl font-bold leading-none text-ink">
                    {INDUSTRIES.reduce((total, seed) => total + seed.relevantMachinery.length, 0)}
                  </dd>
                </div>
                <div className="bg-paper-raised px-4 py-3">
                  <dt className="spec-label">Subcategories</dt>
                  <dd className="mt-1 font-display text-3xl font-bold leading-none text-ink">
                    {INDUSTRIES.reduce((total, seed) => total + seed.subcategories.length, 0)}
                  </dd>
                </div>
                <div className="bg-paper-raised px-4 py-3">
                  <dt className="spec-label">Component categories</dt>
                  <dd className="mt-1 font-display text-3xl font-bold leading-none text-ink">
                    {new Set(INDUSTRIES.flatMap((seed) => seed.componentCategories)).size}
                  </dd>
                </div>
              </dl>
              <Button asChild variant="secondary" size="md" className="mt-6">
                <Link href={PUBLIC_ROUTES.industries}>
                  Browse the industry directory
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-8">
            <ul className="overflow-hidden rounded-lg border border-line bg-paper-raised shadow-card">
              {INDUSTRIES.map((seed) => (
                <VerticalRow key={seed.slug} seed={seed} />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
