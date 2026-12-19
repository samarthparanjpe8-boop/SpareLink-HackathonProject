/**
 * Spare-part catalogue, unified search and supplier inventory CRUD.
 * Mirrors /api/v1/parts* and /api/v1/search (section 15.2).
 */
import { apiRequest, maybeUnwrap } from "@/lib/api";
function normalizeFacetList(list) {
    if (!Array.isArray(list))
        return [];
    return list
        .map((entry) => {
        if (typeof entry === "string")
            return entry;
        if (entry && typeof entry === "object" && "value" in entry) {
            return String(entry.value);
        }
        return "";
    })
        .filter(Boolean);
}
function normalizePartListResponse(response) {
    const rawFacets = response.facets;
    return {
        ...response,
        facets: {
            categories: normalizeFacetList(rawFacets?.categories),
            brands: normalizeFacetList(rawFacets?.brands),
        },
    };
}
/** GET /api/v1/parts — returns paginated parts plus category/brand facets. */
export async function listParts(params = {}, options) {
    const response = await apiRequest("/parts", { query: params, signal: options?.signal });
    return normalizePartListResponse(response);
}
/** GET /api/v1/search — same contract as listParts, dedicated search route. */
export async function searchParts(params = {}, options) {
    const response = await apiRequest("/search", { query: params, signal: options?.signal });
    return normalizePartListResponse(response);
}
/** GET /api/v1/parts/:id — full specification with populated supplier and industries. */
export async function getPart(id, options) {
    const response = await apiRequest(`/parts/${encodeURIComponent(id)}`, { signal: options?.signal });
    return maybeUnwrap(response);
}
/** POST /api/v1/parts — supplier role only. */
export async function createPart(input, options) {
    const response = await apiRequest("/parts", {
        method: "POST",
        body: input,
        signal: options?.signal,
    });
    return maybeUnwrap(response);
}
/** PUT /api/v1/parts/:id — owner supplier only. */
export async function updatePart(id, input, options) {
    const response = await apiRequest(`/parts/${encodeURIComponent(id)}`, { method: "PUT", body: input, signal: options?.signal });
    return maybeUnwrap(response);
}
/** DELETE /api/v1/parts/:id — soft-deletes when referenced by requests or transactions. */
export async function deletePart(id, options) {
    const response = await apiRequest(`/parts/${encodeURIComponent(id)}`, { method: "DELETE", signal: options?.signal });
    return maybeUnwrap(response);
}
/** PATCH /api/v1/parts/:id/stock — updates stock and recomputes availabilityStatus. */
export async function updateStock(id, input, options) {
    const response = await apiRequest(`/parts/${encodeURIComponent(id)}/stock`, { method: "PATCH", body: input, signal: options?.signal });
    return maybeUnwrap(response);
}
/** GET /api/v1/parts?supplierId=... helper for a supplier's own inventory. */
export async function listSupplierParts(supplierId, params = {}, options) {
    const response = await apiRequest("/parts", {
        query: { ...params, supplierId },
        signal: options?.signal,
    });
    return normalizePartListResponse(response);
}
export const partService = {
    listParts,
    searchParts,
    getPart,
    createPart,
    updatePart,
    deletePart,
    updateStock,
    listSupplierParts,
};
