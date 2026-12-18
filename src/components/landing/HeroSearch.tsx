"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  ChevronDown,
  MapPin,
  Search,
  SearchX,
} from "lucide-react";

import {
  AvailabilityBadge,
  Badge,
  ConditionBadge,
  SupplierTypeBadge,
  VerificationBadge,
} from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { PartIllustration } from "@/components/parts/PartIllustration";
import { INDUSTRIES, INDUSTRY_BY_SLUG, industryShortName } from "@/constants/industries";
import { PUBLIC_ROUTES } from "@/constants/routes";
import type { SampleListing } from "@/constants/sampleParts";
import { formatMoney, formatNumber } from "@/lib/formatters";
import { defaultSampleListing, matchSampleListings } from "@/lib/sampleSearch";
import { cn } from "@/lib/utils";

const QUICK_QUERIES = ["6205-2RS", "2 HP motor", "DN50 valve", "SPB 2240"] as const;

interface PreviewState {
  kind: "default" | "search";
  matches: SampleListing[];
  relaxed: boolean;
}

function resolvePreview(query: string, industrySlug: string): PreviewState {
  const trimmed = query.trim();
  if (!trimmed) {
    const listing = defaultSampleListing(industrySlug || null);
    return { kind: "default", matches: listing ? [listing] : [], relaxed: false };
  }
  const result = matchSampleListings(trimmed, industrySlug || null);
  return { kind: "search", matches: result.matches, relaxed: result.relaxed };
}

function SamplePreviewCard({ listing }: { listing: SampleListing }) {
  const needsConditionBadge =
    listing.condition !== "new" || listing.supplier.supplierType === "refurbished_used";
  const liveSearchHref = `${PUBLIC_ROUTES.parts}?q=${encodeURIComponent(listing.partNumber)}`;

  return (
    <div className="rounded-md border border-line bg-paper-elevated p-4 shadow-card">
      <div className="flex gap-4">
        <PartIllustration
          category={listing.componentCategory}
          label={`${listing.name} technical drawing`}
          className="w-24 shrink-0 self-start sm:w-32"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {needsConditionBadge ? (
              <ConditionBadge
                condition={listing.condition}
                supplierType={listing.supplier.supplierType}
              />
            ) : null}
            <AvailabilityBadge status={listing.availabilityStatus} />
            <span className="spec-label ml-auto hidden sm:inline">{listing.componentCategory}</span>
          </div>
          <h3 className="mt-2 text-base font-semibold leading-snug text-ink">{listing.name}</h3>
          <p className="part-number mt-0.5 text-xs text-ink-secondary">
            <span className="font-semibold text-petrol-800">{listing.partNumber}</span>
            <span className="text-ink-faint"> · </span>
            {listing.manufacturer}
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-line-soft pt-2.5">
            {listing.specs.slice(0, 4).map((spec) => (
              <div key={spec.label} className="min-w-0">
                <dt className="spec-label truncate text-ink-faint">{spec.label}</dt>
                <dd className="truncate font-mono text-xs font-medium text-ink-secondary">{spec.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 border-t border-line-soft pt-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="font-display text-2xl font-bold leading-none text-ink">
              {formatMoney(listing.price, listing.currency)}
            </span>
            <span className="text-xs text-ink-muted">
              / unit · MOQ {formatNumber(listing.minimumOrderQuantity)} ·{" "}
              {formatNumber(listing.availableQuantity)} available
            </span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-ink-secondary">
            <Building2 size={13} aria-hidden="true" className="shrink-0 text-ink-faint" />
            <span className="font-medium">{listing.supplier.businessName}</span>
            <SupplierTypeBadge type={listing.supplier.supplierType} compact />
            <VerificationBadge status={listing.supplier.verificationStatus} />
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-muted">
            <MapPin size={12} aria-hidden="true" className="shrink-0 text-ink-faint" />
            {listing.supplier.city}, {listing.supplier.state}
          </p>
        </div>
        <Button asChild variant="secondary" size="sm" className="self-start sm:self-auto">
          <Link href={liveSearchHref}>
            Search live catalogue
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

/**
 * Hero right-hand console (sections 5.1 items 2–3): a working part-number
 * lookup over clearly-labelled sample records with a realistic result preview.
 * Submitting runs a live catalogue search on /parts (or opens the selected
 * industry page when no query is entered).
 */
export function HeroSearch() {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [industrySlug, setIndustrySlug] = React.useState("");
  const [selectedKey, setSelectedKey] = React.useState<string | null>(null);

  const trimmedQuery = query.trim();
  const preview = React.useMemo(() => resolvePreview(query, industrySlug), [query, industrySlug]);
  const activeListing =
    preview.matches.find((listing) => listing.key === selectedKey) ?? preview.matches[0] ?? null;

  const industry = industrySlug ? INDUSTRY_BY_SLUG[industrySlug] : undefined;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (trimmedQuery) {
      const params = new URLSearchParams({ q: trimmedQuery });
      if (industrySlug) params.set("industry", industrySlug);
      router.push(`${PUBLIC_ROUTES.parts}?${params.toString()}`);
    } else if (industrySlug) {
      router.push(PUBLIC_ROUTES.industryDetail(industrySlug));
    } else {
      router.push(PUBLIC_ROUTES.parts);
    }
  };

  const applyQuickQuery = (value: string) => {
    setQuery(value);
    setSelectedKey(null);
  };

  const previewCaption =
    preview.kind === "default"
      ? industry
        ? `Sample listing for ${industry.shortName}`
        : "Sample listing"
      : preview.matches.length > 0
        ? `${preview.matches.length} sample ${preview.matches.length === 1 ? "match" : "matches"}`
        : "No sample match";

  return (
    <div className="overflow-hidden rounded-lg border border-line-strong bg-paper-raised shadow-raised">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-paper-sunk px-4 py-2.5">
        <span className="flex items-center gap-2">
          <Search size={13} aria-hidden="true" className="text-petrol-700" />
          <span className="font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-ink-secondary">
            Part lookup
          </span>
        </span>
        <Badge tone="outline" size="sm">
          Sample preview
        </Badge>
      </div>

      <div className="p-4 sm:p-5">
        <form onSubmit={handleSubmit} className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_10.5rem_auto]">
          <div className="relative min-w-0">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
            />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Part name, part number or machinery"
              aria-label="Part name, part number or machinery"
              autoComplete="off"
              spellCheck={false}
              className={fieldControlClass({ className: "pl-9" })}
            />
          </div>
          <div className="relative min-w-0">
            <select
              value={industrySlug}
              onChange={(event) => {
                setIndustrySlug(event.target.value);
                setSelectedKey(null);
              }}
              aria-label="Filter preview by industry"
              className={fieldControlClass({ className: "appearance-none truncate pr-8" })}
            >
              <option value="">All industries</option>
              {INDUSTRIES.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.shortName}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted"
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            size="md"
            leftIcon={<Search size={14} aria-hidden="true" />}
            className="sm:px-4"
          >
            Search
          </Button>
        </form>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="spec-label">Try</span>
          {QUICK_QUERIES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => applyQuickQuery(item)}
              className={cn(
                "rounded-xs border px-1.5 py-0.5 font-mono text-2xs leading-4 transition-colors",
                query === item
                  ? "border-petrol-500 bg-petrol-50 text-petrol-800"
                  : "border-line bg-paper text-ink-secondary hover:border-petrol-400 hover:text-petrol-800",
              )}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="mt-4 border-t border-line pt-3.5">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="spec-label">{previewCaption}</span>
            <span className="text-2xs text-ink-muted">Sample record — not a live listing</span>
          </div>

          {preview.matches.length > 1 ? (
            <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Sample matches">
              {preview.matches.map((listing) => {
                const active = activeListing?.key === listing.key;
                return (
                  <button
                    key={listing.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedKey(listing.key)}
                    className={cn(
                      "rounded-xs border px-2 py-1 font-mono text-2xs leading-4 transition-colors",
                      active
                        ? "border-petrol-600 bg-petrol-700 text-paper-raised"
                        : "border-line bg-paper text-ink-secondary hover:border-petrol-400 hover:text-petrol-800",
                    )}
                  >
                    {listing.partNumber}
                  </button>
                );
              })}
            </div>
          ) : null}

          {preview.relaxed && industry ? (
            <p className="mb-2.5 rounded-sm border border-steel-line bg-steel-soft px-2.5 py-2 text-xs leading-snug text-steel">
              No sample record for {industry.shortName} matches “{trimmedQuery}”. Showing a match from{" "}
              {industryShortName({
                name: activeListing?.industrySlugs[0] ?? "another industry",
                slug: activeListing?.industrySlugs[0],
              })}
              .
            </p>
          ) : null}

          {activeListing ? (
            <SamplePreviewCard listing={activeListing} />
          ) : preview.kind === "search" ? (
            <div className="rounded-md border border-dashed border-line-strong bg-paper px-4 py-6">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="blueprint-grid flex size-10 shrink-0 items-center justify-center rounded-sm border border-line-strong bg-paper-raised text-ink-muted"
                >
                  <SearchX size={18} />
                </span>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-ink">
                    No sample match for “{trimmedQuery}”
                  </h3>
                  <p className="mt-1 max-w-md text-sm leading-relaxed text-ink-secondary">
                    The sample lookup covers a handful of records. Run the live catalogue search to
                    check every active listing{industry ? ` in ${industry.shortName}` : ""}.
                  </p>
                  <Button asChild variant="primary" size="sm" className="mt-3">
                    <Link
                      href={`${PUBLIC_ROUTES.parts}?${new URLSearchParams({
                        q: trimmedQuery,
                        ...(industrySlug ? { industry: industrySlug } : {}),
                      }).toString()}`}
                    >
                      Search live catalogue
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          ) : industry ? (
            <div className="rounded-md border border-dashed border-line-strong bg-paper px-4 py-6">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="blueprint-grid flex size-10 shrink-0 items-center justify-center rounded-sm border border-line-strong bg-paper-raised text-ink-muted"
                >
                  <Search size={18} />
                </span>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-ink">
                    No sample listing for {industry.shortName} yet
                  </h3>
                  <p className="mt-1 max-w-md text-sm leading-relaxed text-ink-secondary">
                    Search the live catalogue for parts in this vertical, or open the industry page to
                    see its machinery and specialised suppliers.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button asChild variant="primary" size="sm">
                      <Link href={`${PUBLIC_ROUTES.parts}?industry=${encodeURIComponent(industry.slug)}`}>
                        Search live catalogue
                      </Link>
                    </Button>
                    <Button asChild variant="secondary" size="sm">
                      <Link href={PUBLIC_ROUTES.industryDetail(industry.slug)}>
                        Explore {industry.shortName}
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
