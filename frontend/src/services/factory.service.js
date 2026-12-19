/**
 * Factory-owned profile updates and saved-supplier bookmarks.
 * Mirrors PUT /api/v1/factories/profile and
 * GET / POST / DELETE /api/v1/factories/saved-suppliers (sections 14.2, 16.2).
 */
import { apiRequest, maybeUnwrap } from "@/lib/api";
/** PUT /api/v1/factories/profile — factory role only. */
export async function updateFactoryProfile(input, options) {
    const response = await apiRequest("/factories/profile", { method: "PUT", body: input, signal: options?.signal });
    return maybeUnwrap(response);
}
export async function listSavedSuppliers(options) {
    const response = await apiRequest("/factories/saved-suppliers", { signal: options?.signal });
    const rows = Array.isArray(response) ? response : response.data;
    return rows.map((item) => ({
        ...item,
        supplierId: item.supplierId ?? item.supplier?._id,
    }));
}
export async function saveSupplier(supplierId, options) {
    const response = await apiRequest("/factories/saved-suppliers", { method: "POST", body: { supplierId }, signal: options?.signal });
    const item = maybeUnwrap(response);
    return {
        ...item,
        supplierId: item.supplierId ?? item.supplier?._id ?? supplierId,
    };
}
export async function unsaveSupplier(supplierId, options) {
    await apiRequest(`/factories/saved-suppliers/${encodeURIComponent(supplierId)}`, {
        method: "DELETE",
        signal: options?.signal,
    });
}
export const factoryService = {
    updateFactoryProfile,
    listSavedSuppliers,
    saveSupplier,
    unsaveSupplier,
};
