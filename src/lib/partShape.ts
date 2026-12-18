/**
 * Tolerant readers for populated `PartView` references.
 *
 * The API populates `supplierId` with a SupplierProfile and `industryIds` with
 * Industry documents, but supplier-detail listings occasionally arrive with a
 * raw id. These helpers keep public cards rendering either way without
 * inventing data.
 */

import type { Industry, PartView, SupplierProfile } from "@/types";

export function partSupplier(part: PartView): SupplierProfile | null {
  const supplier = part.supplierId as unknown;
  if (supplier && typeof supplier === "object" && "businessName" in supplier) {
    return supplier as SupplierProfile;
  }
  return null;
}

export function partIndustries(part: PartView): Industry[] {
  const industries = part.industryIds as unknown;
  if (!Array.isArray(industries)) return [];
  return industries.filter(
    (entry): entry is Industry =>
      Boolean(entry) && typeof entry === "object" && "name" in (entry as Record<string, unknown>),
  );
}

/** Up to `limit` specification entries in insertion order. */
export function topSpecs(part: Pick<PartView, "specifications">, limit = 3): { label: string; value: string }[] {
  if (!part.specifications || typeof part.specifications !== "object") return [];
  return Object.entries(part.specifications)
    .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== "")
    .slice(0, limit)
    .map(([label, value]) => ({ label, value: String(value) }));
}
