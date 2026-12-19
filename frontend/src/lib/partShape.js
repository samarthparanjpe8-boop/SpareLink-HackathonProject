/**
 * Tolerant readers for populated `PartView` references.
 *
 * The API populates `supplierId` with a SupplierProfile and `industryIds` with
 * Industry documents, but supplier-detail listings occasionally arrive with a
 * raw id. These helpers keep public cards rendering either way without
 * inventing data.
 */
export function partSupplier(part) {
    const withSupplier = part;
    if (withSupplier.supplier && typeof withSupplier.supplier === "object" && "businessName" in withSupplier.supplier) {
        return withSupplier.supplier;
    }
    const supplier = part.supplierId;
    if (supplier && typeof supplier === "object" && "businessName" in supplier) {
        return supplier;
    }
    return null;
}
export function partIndustries(part) {
    const industries = part.industryIds;
    if (!Array.isArray(industries))
        return [];
    return industries.filter((entry) => Boolean(entry) && typeof entry === "object" && "name" in entry);
}
/** Up to `limit` specification entries in insertion order. */
export function topSpecs(part, limit = 3) {
    if (!part.specifications || typeof part.specifications !== "object")
        return [];
    return Object.entries(part.specifications)
        .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== "")
        .slice(0, limit)
        .map(([label, value]) => ({ label, value: String(value) }));
}
