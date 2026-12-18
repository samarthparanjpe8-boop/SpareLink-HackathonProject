"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";

import { SupplierTypeBadge, VerificationBadge } from "@/components/common/Badge";
import { industryShortName } from "@/constants/industries";
import { PUBLIC_ROUTES } from "@/constants/routes";
import { formatDistance } from "@/lib/formatters";
import { cn, initials } from "@/lib/utils";
import type { SupplierProfile } from "@/types";

function listPreview(items: readonly string[], limit: number): string {
  const shown = items.slice(0, limit).join(", ");
  const remaining = items.length - limit;
  return remaining > 0 ? `${shown} +${remaining} more` : shown;
}

export interface SupplierCardProps {
  supplier: SupplierProfile;
  /** Optional control placed on the top-right of the card (e.g. Save toggle). */
  headerAction?: React.ReactNode;
  /** Optional quick-view callback used inside dashboard views. */
  onInspect?: (supplier: SupplierProfile) => void;
  /** Optional extra footer metadata/action beside the profile link. */
  footerExtra?: React.ReactNode;
  className?: string;
}

/**
 * Supplier directory card (section 5.3): business name and logo, supplier type
 * and verification badges, industries served, city/state, machinery supported
 * and product categories.
 */
export function SupplierCard({ supplier, headerAction, onInspect, footerExtra, className }: SupplierCardProps) {
  const industries = Array.isArray(supplier.industriesServed) ? supplier.industriesServed : [];
  const machinery = Array.isArray(supplier.machinerySupported) ? supplier.machinerySupported : [];
  const categories = Array.isArray(supplier.componentCategories) ? supplier.componentCategories : [];
  const profileHref = PUBLIC_ROUTES.supplierProfile(supplier._id);
  const shownIndustries = industries.slice(0, 3);
  const extraIndustries = industries.length - shownIndustries.length;

  return (
    <article
      className={cn(
        "group flex h-full flex-col rounded-md border border-line bg-paper-raised p-4 shadow-card transition-colors hover:border-line-strong sm:p-5",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-petrol-800 bg-petrol-800 font-display text-lg font-bold leading-none text-paper-raised"
        >
          {initials(supplier.businessName)}
          {supplier.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- supplier-provided logo on an arbitrary host
            <img
              src={supplier.logoUrl}
              alt=""
              loading="lazy"
              className="absolute inset-0 size-full object-cover"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          ) : null}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-xl font-bold leading-tight text-ink">
            {onInspect ? (
              <button
                type="button"
                onClick={() => onInspect(supplier)}
                className="text-left underline-offset-4 hover:text-petrol-800 hover:underline"
              >
                {supplier.businessName}
              </button>
            ) : (
              <Link href={profileHref} className="underline-offset-4 hover:text-petrol-800 hover:underline">
                {supplier.businessName}
              </Link>
            )}
          </h3>
          <p className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <SupplierTypeBadge type={supplier.supplierType} compact />
            <VerificationBadge status={supplier.verificationStatus} />
          </p>
        </div>
        {headerAction ? <div className="shrink-0">{headerAction}</div> : null}
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
        <MapPin size={13} aria-hidden="true" className="shrink-0 text-ink-faint" />
        <span className="truncate">
          {[supplier.city, supplier.state, supplier.pinCode].filter(Boolean).join(", ")}
          {typeof supplier.distanceKm === "number" ? ` · ${formatDistance(supplier.distanceKm)}` : ""}
        </span>
      </p>

      {industries.length > 0 ? (
        <ul className="mt-3.5 flex flex-wrap gap-1.5" aria-label="Industries served">
          {shownIndustries.map((industry) => (
            <li
              key={industry._id}
              className="inline-flex max-w-full items-center rounded-xs border border-line-soft bg-paper px-1.5 py-0.5 text-2xs font-medium leading-4 text-ink-secondary"
            >
              <span className="truncate">{industryShortName(industry)}</span>
            </li>
          ))}
          {extraIndustries > 0 ? (
            <li className="inline-flex items-center rounded-xs border border-line-soft bg-paper px-1.5 py-0.5 font-mono text-2xs leading-4 text-ink-muted">
              +{extraIndustries}
            </li>
          ) : null}
        </ul>
      ) : null}

      <dl className="mt-4 grid gap-2.5 border-t border-line-soft pt-3.5 text-xs">
        {machinery.length > 0 ? (
          <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2">
            <dt className="spec-label pt-0.5">Machinery</dt>
            <dd className="leading-relaxed text-ink-secondary">{listPreview(machinery, 3)}</dd>
          </div>
        ) : null}
        {categories.length > 0 ? (
          <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2">
            <dt className="spec-label pt-0.5">Categories</dt>
            <dd className="leading-relaxed text-ink-secondary">{listPreview(categories, 4)}</dd>
          </div>
        ) : null}
      </dl>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-3">
        {onInspect ? (
          <button
            type="button"
            onClick={() => onInspect(supplier)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-petrol-700 underline-offset-4 transition-colors hover:text-petrol-800 hover:underline"
          >
            View supplier profile
            <ArrowRight size={14} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
          </button>
        ) : (
          <Link
            href={profileHref}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-petrol-700 underline-offset-4 transition-colors hover:text-petrol-800 hover:underline"
          >
            View supplier profile
            <ArrowRight size={14} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
        {footerExtra}
      </div>
    </article>
  );
}
