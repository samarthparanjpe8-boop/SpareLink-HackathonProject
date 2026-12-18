"use client";

import Link from "next/link";

import { BadgeSection } from "./sections/BadgeSection";
import { ButtonSection } from "./sections/ButtonSection";
import { ConfirmSection } from "./sections/ConfirmSection";
import { DataTableSection } from "./sections/DataTableSection";
import { EmptyStateSection } from "./sections/EmptyStateSection";
import { ErrorBoundarySection } from "./sections/ErrorBoundarySection";
import { FormFieldSection } from "./sections/FormFieldSection";
import { ModalSection } from "./sections/ModalSection";
import { PaginationSection } from "./sections/PaginationSection";
import { SkeletonSection } from "./sections/SkeletonSection";
import { ToastSection } from "./sections/ToastSection";

const SECTIONS = [
  { id: "buttons", index: "01", label: "Button" },
  { id: "badges", index: "02", label: "Badge" },
  { id: "form-field", index: "03", label: "FormField" },
  { id: "modal", index: "04", label: "Modal" },
  { id: "confirm-dialog", index: "05", label: "ConfirmDialog" },
  { id: "toast", index: "06", label: "Toast" },
  { id: "data-table", index: "07", label: "DataTable" },
  { id: "empty-state", index: "08", label: "EmptyState" },
  { id: "error-boundary", index: "09", label: "ErrorBoundary" },
  { id: "pagination", index: "10", label: "Pagination" },
  { id: "skeleton", index: "11", label: "SkeletonLoader" },
] as const;

const BENCH_STATS = [
  { value: "11", label: "Components" },
  { value: "10", label: "Badge tones" },
  { value: "7", label: "Request states" },
  { value: "8", label: "Supplier types" },
] as const;

export function Showcase() {
  return (
    <div className="min-h-dvh bg-paper">
      {/* Development strip */}
      <div className="border-b border-line bg-paper-raised">
        <div className="mx-auto flex max-w-shell flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-5 py-2.5 sm:px-8">
          <p className="part-number text-2xs uppercase tracking-[0.1em] text-ink-muted">
            SpareLink <span className="text-ink-faint">/</span> Dev bench{" "}
            <span className="text-ink-faint">/</span> <span className="text-ink">UI kit</span>
          </p>
          <div className="flex items-center gap-4">
            <p className="flex items-center gap-1.5 font-mono text-2xs uppercase tracking-[0.08em] text-amber-ink">
              <span aria-hidden="true" className="inline-block size-1.5 bg-amber-ink" />
              Development only · remove before production
            </p>
            <Link
              href="/"
              className="part-number shrink-0 whitespace-nowrap text-2xs uppercase tracking-[0.08em] text-ink-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink"
            >
              Back to app
            </Link>
          </div>
        </div>
      </div>

      {/* Bench header */}
      <header className="border-b border-line">
        <div className="mx-auto grid max-w-shell gap-8 px-5 py-10 sm:px-8 sm:py-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-12">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="spec-label text-petrol-700">Phase 1 · Section 2.2 common components</p>
              <p className="spec-label hidden sm:inline">Dwg. SL-UI-001 · Rev. A</p>
            </div>
            <h1 className="mt-3 max-w-3xl font-display text-display-lg font-bold text-ink">
              Component kit bench
            </h1>
            <p className="mt-3 max-w-prose text-base leading-relaxed text-ink-secondary">
              Eleven shared controls built on Radix primitives and the SpareLink tokens: warm paper, ink
              hairlines, one petrol action colour, signal orange held back for urgency. Every variant and
              state is mounted below at real size — interact with them, resize the window, and check the
              mobile fallbacks.
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line-strong bg-line sm:grid-cols-4 lg:w-[27rem] lg:grid-cols-2">
            {BENCH_STATS.map((stat) => (
              <div key={stat.label} className="bg-paper-raised px-4 py-3.5">
                <dd className="font-display text-3xl font-bold leading-none text-ink">{stat.value}</dd>
                <dt className="spec-label mt-1.5">{stat.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </header>

      {/* Section index */}
      <nav aria-label="Bench sections" className="sticky top-0 z-30 border-b border-line bg-paper">
        <div className="mx-auto flex max-w-shell gap-0.5 overflow-x-auto px-5 py-2 [scrollbar-width:none] sm:px-8 [&::-webkit-scrollbar]:hidden">
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="whitespace-nowrap rounded-sm px-2 py-1.5 font-mono text-2xs uppercase tracking-[0.07em] text-ink-muted transition-colors hover:bg-paper-sunk hover:text-ink"
            >
              <span className="mr-1 text-petrol-700">{section.index}</span>
              {section.label}
            </a>
          ))}
        </div>
      </nav>

      {/* Specimens */}
      <main id="main-content" className="mx-auto max-w-shell space-y-14 px-5 py-10 sm:px-8 sm:py-12">
        <ButtonSection />
        <BadgeSection />
        <FormFieldSection />
        <ModalSection />
        <ConfirmSection />
        <ToastSection />
        <DataTableSection />
        <EmptyStateSection />
        <ErrorBoundarySection />
        <PaginationSection />
        <SkeletonSection />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-shell flex-wrap items-center justify-between gap-2 px-5 py-5 sm:px-8">
          <p className="spec-label">End of bench · 11 / 11 components rendered</p>
          <p className="part-number text-2xs text-ink-faint">
            Delete <span className="text-ink-muted">src/app/dev/ui</span> before production
          </p>
        </div>
      </footer>
    </div>
  );
}
