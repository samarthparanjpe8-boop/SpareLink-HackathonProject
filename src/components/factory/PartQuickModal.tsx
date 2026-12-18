"use client";

import * as React from "react";
import { Building2, MapPin, Send } from "lucide-react";

import {
  AvailabilityBadge,
  ConditionBadge,
  SupplierTypeBadge,
  VerificationBadge,
} from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import { PartIllustration } from "@/components/parts/PartIllustration";
import { industryShortName } from "@/constants/industries";
import { formatDistance, formatMoney, formatNumber } from "@/lib/formatters";
import { partIndustries, partSupplier } from "@/lib/partShape";
import type { PartView, SupplierProfile } from "@/types";

export interface PartQuickModalProps {
  part: PartView | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRequestPart: (part: PartView) => void;
  onInspectSupplier?: (supplier: SupplierProfile) => void;
}

/**
 * In-workspace specification sheet modal for inspecting a spare part before
 * submitting a procurement request.
 */
export function PartQuickModal({
  part,
  open,
  onOpenChange,
  onRequestPart,
  onInspectSupplier,
}: PartQuickModalProps) {
  if (!part) return null;

  const supplier = partSupplier(part);
  const industries = partIndustries(part);
  const specEntries = Object.entries(part.specifications ?? {}).filter(
    ([k, v]) => k.trim() !== "" && String(v).trim() !== "",
  );
  const needsConditionBadge = part.condition !== "new" || supplier?.supplierType === "refurbished_used";
  const outOfStock = part.availabilityStatus === "out_of_stock";

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      eyebrow={part.componentCategory || "Spare part specification"}
      title={part.name}
      description={`Part no. ${part.partNumber}${part.manufacturer ? ` · ${part.manufacturer}` : ""}`}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            disabled={outOfStock}
            leftIcon={<Send size={14} aria-hidden="true" />}
            onClick={() => {
              onOpenChange(false);
              onRequestPart(part);
            }}
          >
            {outOfStock ? "Out of stock" : "Request quote / part"}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
          <div className="relative overflow-hidden rounded-md border border-line">
            <PartIllustration category={part.componentCategory} label={part.name} className="rounded-none border-0" />
          </div>
          <div className="flex flex-col justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <AvailabilityBadge status={part.availabilityStatus} />
                {needsConditionBadge ? (
                  <ConditionBadge condition={part.condition} supplierType={supplier?.supplierType} />
                ) : null}
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">{part.description}</p>
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-3 border-t border-line-soft pt-3">
              <div>
                <span className="font-display text-2xl font-bold leading-none text-ink">
                  {formatMoney(part.price, part.currency)}
                </span>
                <span className="ml-1.5 text-xs text-ink-muted">/ unit</span>
              </div>
              <p className="spec-label">
                MOQ {formatNumber(part.minimumOrderQuantity)} · {formatNumber(part.availableQuantity)} available
              </p>
            </div>
          </div>
        </div>

        {/* Technical specifications table */}
        {specEntries.length > 0 ? (
          <div>
            <p className="spec-label mb-2">Technical specifications</p>
            <dl className="grid divide-y divide-line-soft overflow-hidden rounded-md border border-line bg-paper-raised sm:grid-cols-2 sm:divide-y-0">
              {specEntries.map(([key, value], index) => (
                <div
                  key={key}
                  className={`flex items-center justify-between gap-3 border-line-soft px-3.5 py-2 text-xs ${
                    index > 1 ? "sm:border-t" : ""
                  } ${index % 2 === 1 ? "sm:border-l" : ""}`}
                >
                  <dt className="spec-label text-ink-muted">{key}</dt>
                  <dd className="font-mono font-medium text-ink">{String(value)}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}

        {/* Compatible industries & machinery */}
        <div className="grid gap-4 sm:grid-cols-2">
          {industries.length > 0 ? (
            <div>
              <p className="spec-label mb-1.5">Industries</p>
              <div className="flex flex-wrap gap-1.5">
                {industries.map((ind) => (
                  <span
                    key={ind._id}
                    className="rounded-xs border border-line bg-paper px-2 py-0.5 text-xs text-ink-secondary"
                  >
                    {industryShortName(ind)}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
          {part.machineryCategories.length > 0 ? (
            <div>
              <p className="spec-label mb-1.5">Compatible machinery</p>
              <div className="flex flex-wrap gap-1.5">
                {part.machineryCategories.map((machine) => (
                  <span
                    key={machine}
                    className="rounded-xs border border-line bg-paper px-2 py-0.5 font-mono text-2xs text-ink-secondary"
                  >
                    {machine}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Supplier provenance */}
        {supplier ? (
          <div className="rounded-md border border-line bg-paper p-3.5">
            <p className="spec-label">Supplier provenance</p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Building2 size={14} aria-hidden="true" className="text-ink-faint" />
                  <span className="text-sm font-semibold text-ink">{supplier.businessName}</span>
                  <SupplierTypeBadge type={supplier.supplierType} compact />
                  <VerificationBadge status={supplier.verificationStatus} />
                </div>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                  <MapPin size={13} aria-hidden="true" className="text-ink-faint" />
                  <span>
                    {[supplier.address, supplier.city, supplier.state, supplier.pinCode].filter(Boolean).join(", ")}
                    {typeof part.distanceKm === "number" ? ` · ${formatDistance(part.distanceKm)}` : ""}
                  </span>
                </p>
              </div>
              {onInspectSupplier ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    onOpenChange(false);
                    onInspectSupplier(supplier);
                  }}
                >
                  View supplier
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
