/**
 * Supplier directory, public profile and supplier-owned profile updates.
 * Mirrors /api/v1/suppliers* and PUT /api/v1/suppliers/profile (sections 13.2, 14.2).
 */

import { apiRequest, maybeUnwrap } from "@/lib/api";
import type {
  ApiSuccess,
  PaginatedResponse,
  PartView,
  RequestOptions,
  SupplierDetail,
  SupplierListParams,
  SupplierProfile,
  UpdateSupplierProfileInput,
} from "@/types";

export async function listSuppliers(
  params: SupplierListParams = {},
  options?: RequestOptions,
): Promise<PaginatedResponse<SupplierProfile>> {
  return apiRequest<PaginatedResponse<SupplierProfile>>("/suppliers", {
    query: params,
    signal: options?.signal,
  });
}

/**
 * Full SupplierProfile plus its paginated active SparePart listings.
 * Tolerates either `{ supplier, listings, pagination }` or a bare profile.
 */
export async function getSupplier(
  id: string,
  params: { page?: number; limit?: number } = {},
  options?: RequestOptions,
): Promise<SupplierDetail> {
  const response = await apiRequest<SupplierDetail | SupplierProfile | ApiSuccess<SupplierDetail | SupplierProfile>>(
    `/suppliers/${encodeURIComponent(id)}`,
    { query: params, signal: options?.signal },
  );
  const payload = maybeUnwrap(response);
  if (payload && typeof payload === "object" && "supplier" in payload) {
    return payload as SupplierDetail;
  }
  const raw = payload as SupplierProfile & { listings?: PartView[]; parts?: PartView[] };
  const listings = raw.listings ?? raw.parts ?? [];
  const { listings: _listings, parts: _parts, ...supplier } = raw;
  void _listings;
  void _parts;
  return {
    supplier: supplier as SupplierProfile,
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
export async function updateSupplierProfile(
  input: UpdateSupplierProfileInput,
  options?: RequestOptions,
): Promise<SupplierProfile> {
  const response = await apiRequest<SupplierProfile | ApiSuccess<SupplierProfile>>(
    "/suppliers/profile",
    { method: "PUT", body: input, signal: options?.signal },
  );
  return maybeUnwrap(response);
}

export const supplierService = {
  listSuppliers,
  getSupplier,
  updateSupplierProfile,
};
