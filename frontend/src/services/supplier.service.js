/**
 * Supplier directory, public profile and supplier-owned profile updates.
 * Mirrors /api/v1/suppliers* and PUT /api/v1/suppliers/profile (sections 13.2, 14.2).
 */
import { apiRequest, maybeUnwrap } from "@/lib/api";
export async function listSuppliers(params = {}, options) {
    return apiRequest("/suppliers", {
        query: params,
        signal: options?.signal,
    });
}
/**
 * Full SupplierProfile plus its paginated active SparePart listings.
 * Tolerates either `{ supplier, listings, pagination }` or a bare profile.
 */
export async function getSupplier(id, params = {}, options) {
    const response = await apiRequest(`/suppliers/${encodeURIComponent(id)}`, { query: params, signal: options?.signal });
    const payload = maybeUnwrap(response);
    if (payload && typeof payload === "object" && "supplier" in payload) {
        const rawDetail = payload;
        const listings = rawDetail.listings ?? rawDetail.parts ?? [];
        return {
            supplier: rawDetail.supplier,
            listings,
            pagination: rawDetail.pagination ??
                rawDetail.partsPagination ?? {
                page: params.page ?? 1,
                limit: params.limit ?? listings.length,
                total: listings.length,
                totalPages: 1,
            },
        };
    }
    const raw = payload;
    const listings = raw.listings ?? raw.parts ?? [];
    const { listings: _listings, parts: _parts, ...supplier } = raw;
    void _listings;
    void _parts;
    return {
        supplier: supplier,
        listings,
        pagination: {
            page: params.page ?? 1,
            limit: params.limit ?? listings.length,
            total: listings.length,
            totalPages: 1,
        },
    };
}
/** PUT /api/v1/suppliers/profile — supplier role only. */
export async function updateSupplierProfile(input, options) {
    const response = await apiRequest("/suppliers/profile", { method: "PUT", body: input, signal: options?.signal });
    return maybeUnwrap(response);
}
export const supplierService = {
    listSuppliers,
    getSupplier,
    updateSupplierProfile,
};
