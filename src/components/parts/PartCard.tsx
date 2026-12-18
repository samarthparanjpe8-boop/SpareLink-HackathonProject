"use client";

import * as React from "react";
import Link from "next/link";
import { Building2, MapPin, Send } from "lucide-react";

import { AvailabilityBadge, ConditionBadge, VerificationBadge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { PUBLIC_ROUTES } from "@/constants/routes";
import { formatDistance, formatMoney, formatNumber } from "@/lib/formatters";
import { partSupplier, topSpecs } from "@/lib/partShape";
import { cn } from "@/lib/utils";
import type { PartView, SupplierType } from "@/types";

import { PartIllustration } from "./PartIllustration";

export interface PartCardProps {
  part: PartView;
  /**
   * Supplier facts to use when a listing arrives with a raw supplier id
   * instead of a populated profile (e.g. supplier-detail listings).
   */
  supplierFallback?: {
    businessName?: string;
    supplierType?: SupplierType;
    city?: string;
    state?: string;
  };
  /** Optional handler to open a procurement RequestModal directly from the card. */
  onRequestPart?: (part: PartView) => void;
  /** Optional handler to inspect full specifications in-page instead of navigating. */
  onInspectPart?: (part: PartView) => void;
  /** Optional handler to inspect the supplier profile in-page. */
  onInspectSupplier?: (supplier: PartView["supplierId"]) => void;
  requestLabel?: string;
  className?: string;
}

/**
 * Catalogue card for a spare part (section 7.2): blueprint illustration, part
 * name and number, key specifications, mandatory amber condition badge for
 * refurbished/used stock, price/MOQ/availability and supplier provenance.
 */
export function PartCard({
  part,
  supplierFallback,
  onRequestPart,
  onInspectPart,
  onInspectSupplier,
  requestLabel = "Request part",
  className,
}: PartCardProps) {
  const supplier = partSupplier(part);
  const supplierType = supplier?.supplierType ?? supplierFallback?.supplierType;
  const supplierName = supplier?.businessName ?? supplierFallback?.businessName;
  const city = supplier?.city ?? supplierFallback?.city;
  const state = supplier?.state ?? supplierFallback?.state;
  const specs = topSpecs(part, 3);
  const needsConditionBadge = part.condition !== "new" || supplierType === "refurbished_used";
  const href = PUBLIC_ROUTES.partDetail(part._id);
  const outOfStock = part.availabilityStatus === "out_of_stock";

  const visual = (
    <>
      <PartIllustration
        category={part.componentCategory}
        label={`${part.name} technical drawing`}
        className="rounded-none border-0 border-b border-line"
      />
      <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
        {needsConditionBadge ? <ConditionBadge condition={part.condition} supplierType={supplierType} /> : null}
      </div>
      <div className="absolute right-2.5 top-2.5">
        <AvailabilityBadge status={part.availabilityStatus} />
      </div>
    </>
  );

  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-md border border-line bg-paper-raised shadow-card transition-colors hover:border-line-strong",
        className,
      )}
    >
      {onInspectPart ? (
        <button
          type="button"
          onClick={() => onInspectPart(part)}
          className="relative block w-full text-left focus-visible:outline-offset-4"
          tabIndex={-1}
          aria-hidden="true"
        >
          {visual}
        </button>
      ) : (
        <Link href={href} className="relative block focus-visible:outline-offset-4" tabIndex={-1} aria-hidden="true">
          {visual}
        </Link>
      )}

      <div className="flex flex-1 flex-col p-4">
        <p className="spec-label">{part.componentCategory || "Spare part"}</p>
        <h3 className="mt-1 text-base font-semibold leading-snug text-ink">
          {onInspectPart ? (
            <button
              type="button"
              onClick={() => onInspectPart(part)}
              className="text-left underline-offset-4 hover:text-petrol-800 hover:underline"
            >
              {part.name}
            </button>
          ) : (
            <Link href={href} className="underline-offset-4 hover:text-petrol-800 hover:underline">
              {part.name}
            </Link>
          )}
        </h3>
        <p className="part-number mt-1 text-xs text-ink-muted">
          {part.partNumber}
          {part.manufacturer ? <span className="text-ink-faint"> · {part.manufacturer}</span> : null}
        </p>

        {specs.length > 0 ? (
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-line-soft pt-3">
            {specs.map((spec) => (
              <div key={spec.label} className="min-w-0">
                <dt className="spec-label truncate text-ink-faint">{spec.label}</dt>
                <dd className="truncate font-mono text-xs font-medium text-ink-secondary">{spec.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-3 border-t border-line-soft pt-3">
            <div className="min-w-0">
              <p className="flex items-baseline gap-1.5">
                <span className="font-display text-xl font-bold leading-none text-ink">
                  {formatMoney(part.price, part.currency)}
                </span>
                <span className="text-xs text-ink-muted">/ unit</span>
              </p>
              <p className="spec-label mt-1.5 block">
                MOQ {formatNumber(part.minimumOrderQuantity)} · {formatNumber(part.availableQuantity)} available
              </p>
            </div>
          </div>

          <div className="mt-3 space-y-1 border-t border-line-soft pt-3 text-xs text-ink-secondary">
            <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
              <Building2 size={13} aria-hidden="true" className="shrink-0 text-ink-faint" />
              {supplier ? (
                onInspectSupplier ? (
                  <button
                    type="button"
                    onClick={() => onInspectSupplier(supplier)}
                    className="truncate text-left font-medium underline-offset-4 hover:text-petrol-800 hover:underline"
                  >
                    {supplier.businessName}
                  </button>
                ) : (
                  <Link
                    href={PUBLIC_ROUTES.supplierProfile(supplier._id)}
                    className="truncate font-medium underline-offset-4 hover:text-petrol-800 hover:underline"
                  >
                    {supplier.businessName}
                  </Link>
                )
              ) : (
                <span className="truncate font-medium">{supplierName ?? "Supplier"}</span>
              )}
              {supplier ? <VerificationBadge status={supplier.verificationStatus} /> : null}
            </div>
            {city || state ? (
              <p className="flex items-center gap-1.5 text-ink-muted">
                <MapPin size={13} aria-hidden="true" className="shrink-0 text-ink-faint" />
                <span className="truncate">
                  {[city, state].filter(Boolean).join(", ")}
                  {typeof part.distanceKm === "number" ? ` · ${formatDistance(part.distanceKm)}` : ""}
                </span>
              </p>
            ) : null}
          </div>

          {onRequestPart || onInspectPart ? (
            <div className="mt-3.5 flex items-center gap-2 border-t border-line-soft pt-3">
              {onRequestPart ? (
                <Button
                  variant={outOfStock ? "secondary" : "primary"}
                  size="sm"
                  fullWidth
                  disabled={outOfStock}
                  leftIcon={<Send size={13} aria-hidden="true" />}
                  onClick={() => onRequestPart(part)}
                >
                  {outOfStock ? "Out of stock" : requestLabel}
                </Button>
              ) : null}
              {onInspectPart ? (
                <Button variant="secondary" size="sm" onClick={() => onInspectPart(part)}>
                  Specs
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
