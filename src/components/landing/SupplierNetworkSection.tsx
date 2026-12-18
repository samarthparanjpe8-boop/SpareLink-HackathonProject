import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { ConditionBadge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { PUBLIC_ROUTES } from "@/constants/routes";
import { SUPPLIER_TYPES } from "@/constants/supplierTypes";
import { resolveIcon } from "@/lib/iconMap";
import { cn } from "@/lib/utils";

import { SectionHeader } from "./SectionHeader";

/**
 * Landing section 7 (Supplier Network): the eight canonical supplier
 * classifications laid out as a hairline ledger rather than card tiles.
 */
export function SupplierNetworkSection() {
  return (
    <section aria-labelledby="supplier-network-heading" className="border-b border-line bg-paper-raised">
      <div className="mx-auto max-w-shell px-4 py-14 sm:px-6 lg:px-8 lg:py-18">
        <SectionHeader
          title={<span id="supplier-network-heading">A supplier network organised by what each business does.</span>}
          description="Eight classifications, each with its own role in the supply chain. The type is shown on every supplier card and profile so buyers know who they are dealing with."
          action={
            <Button asChild variant="secondary" size="sm">
              <Link href={PUBLIC_ROUTES.suppliers}>
                Open supplier directory
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </Button>
          }
        />

        <ul className="mt-8 grid overflow-hidden rounded-lg border border-line bg-paper-raised md:grid-cols-2">
          {SUPPLIER_TYPES.map((type, index) => {
            const isRefurbished = type.isRefurbishedDealer;
            return (
              <li
                key={type.code}
                className={cn(
                  "flex gap-4 border-line p-5 sm:p-6",
                  index > 0 && "border-t",
                  index === 1 && "md:border-t-0",
                  index % 2 === 1 && "md:border-l",
                  isRefurbished && "bg-amber-soft/35",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-sm border",
                    isRefurbished
                      ? "border-amber-line bg-amber-soft text-amber-ink"
                      : "border-line bg-paper text-petrol-700",
                  )}
                >
                  {React.createElement(resolveIcon(type.icon), { size: 18 })}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold leading-snug text-ink">{type.label}</h3>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{type.description}</p>
                  {isRefurbished ? (
                    <p className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-amber-ink">
                      <ConditionBadge condition="refurbished" supplierType="refurbished_used" />
                      <ConditionBadge condition="used" supplierType="refurbished_used" />
                      <span>applied to every listing from this dealer type</span>
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
