/**
 * Industry taxonomy and classification metadata.
 * Mirrors /api/v1/industries, /api/v1/industries/:id, /categories, /stats
 * and /api/v1/supplier-types (sections 13.2 and 5.1).
 */
import { apiRequest, maybeUnwrap } from "@/lib/api";
function unwrapList(payload) {
    if (Array.isArray(payload))
        return payload;
    return payload.data;
}
export async function listIndustries(params = {}, options) {
    const response = await apiRequest("/industries", {
        query: params,
        auth: false,
        signal: options?.signal,
    });
    return unwrapList(response);
}
/** Accepts either a MongoDB ObjectId or a slug. */
export async function getIndustry(idOrSlug, options) {
    const response = await apiRequest(`/industries/${encodeURIComponent(idOrSlug)}`, { auth: false, signal: options?.signal });
    return maybeUnwrap(response);
}
export async function getIndustryCategories(idOrSlug, options) {
    const response = await apiRequest(`/industries/${encodeURIComponent(idOrSlug)}/categories`, { auth: false, signal: options?.signal });
    return maybeUnwrap(response);
}
/** The 8 canonical supplier classifications with code, label and description. */
export async function listSupplierTypes(options) {
    const response = await apiRequest("/supplier-types", { auth: false, signal: options?.signal });
    if (Array.isArray(response))
        return response;
    return response.data;
}
/** Landing-page statistics computed from the live database. */
export async function getPlatformStats(options) {
    const response = await apiRequest("/industries/stats", {
        auth: false,
        signal: options?.signal,
    });
    return maybeUnwrap(response);
}
/** Aliases kept explicit for callers that prefer the full domain names. */
export const industryService = {
    listIndustries,
    getIndustry,
    getIndustryCategories,
    listSupplierTypes,
    getPlatformStats,
};
