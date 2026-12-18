/**
 * Industry taxonomy and classification metadata.
 * Mirrors /api/v1/industries, /api/v1/industries/:id, /categories, /stats
 * and /api/v1/supplier-types (sections 13.2 and 5.1).
 */

import { apiRequest, maybeUnwrap } from "@/lib/api";
import type {
  ApiSuccess,
  Industry,
  IndustryCategories,
  IndustryDetail,
  IndustryListParams,
  PlatformStats,
  RequestOptions,
  SupplierType,
  SupplierTypeMeta,
} from "@/types";

function unwrapList(payload: Industry[] | ApiSuccess<Industry[]>): Industry[] {
  if (Array.isArray(payload)) return payload;
  return payload.data;
}

export async function listIndustries(
  params: IndustryListParams = {},
  options?: RequestOptions,
): Promise<Industry[]> {
  const response = await apiRequest<Industry[] | ApiSuccess<Industry[]>>("/industries", {
    query: params,
    auth: false,
    signal: options?.signal,
  });
  return unwrapList(response);
}

/** Accepts either a MongoDB ObjectId or a slug. */
export async function getIndustry(idOrSlug: string, options?: RequestOptions): Promise<IndustryDetail> {
  const response = await apiRequest<IndustryDetail | ApiSuccess<IndustryDetail>>(
    `/industries/${encodeURIComponent(idOrSlug)}`,
    { auth: false, signal: options?.signal },
  );
  return maybeUnwrap(response);
}

export async function getIndustryCategories(
  idOrSlug: string,
  options?: RequestOptions,
): Promise<IndustryCategories> {
  const response = await apiRequest<IndustryCategories | ApiSuccess<IndustryCategories>>(
    `/industries/${encodeURIComponent(idOrSlug)}/categories`,
    { auth: false, signal: options?.signal },
  );
  return maybeUnwrap(response);
}

/** The 8 canonical supplier classifications with code, label and description. */
export async function listSupplierTypes(options?: RequestOptions): Promise<SupplierTypeMeta[]> {
  const response = await apiRequest<SupplierTypeMeta[] | ApiSuccess<SupplierTypeMeta[]>>(
    "/supplier-types",
    { auth: false, signal: options?.signal },
  );
  if (Array.isArray(response)) return response;
  return response.data;
}

/** Landing-page statistics computed from the live database. */
export async function getPlatformStats(options?: RequestOptions): Promise<PlatformStats> {
  const response = await apiRequest<PlatformStats | ApiSuccess<PlatformStats>>("/industries/stats", {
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

export type { SupplierType };
