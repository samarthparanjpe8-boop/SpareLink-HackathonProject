/**
 * Spare-part catalogue, unified search and supplier inventory CRUD.
 * Mirrors /api/v1/parts* and /api/v1/search (section 15.2).
 */

import { apiRequest, maybeUnwrap } from "@/lib/api";
import type {
  ApiSuccess,
  DeletePartResponse,
  PaginatedResponse,
  PartInput,
  PartListParams,
  PartListResponse,
  PartView,
  RequestOptions,
  StockUpdateInput,
  UpdatePartInput,
} from "@/types";

/** GET /api/v1/parts — returns paginated parts plus category/brand facets. */
export async function listParts(
  params: PartListParams = {},
  options?: RequestOptions,
): Promise<PartListResponse> {
  return apiRequest<PartListResponse>("/parts", { query: params, signal: options?.signal });
}

/** GET /api/v1/search — same contract as listParts, dedicated search route. */
export async function searchParts(
  params: PartListParams = {},
  options?: RequestOptions,
): Promise<PartListResponse> {
  return apiRequest<PartListResponse>("/search", { query: params, signal: options?.signal });
}

/** GET /api/v1/parts/:id — full specification with populated supplier and industries. */
export async function getPart(id: string, options?: RequestOptions): Promise<PartView> {
  const response = await apiRequest<PartView | ApiSuccess<PartView>>(
    `/parts/${encodeURIComponent(id)}`,
    { signal: options?.signal },
  );
  return maybeUnwrap(response);
}

/** POST /api/v1/parts — supplier role only. */
export async function createPart(input: PartInput, options?: RequestOptions): Promise<PartView> {
  const response = await apiRequest<PartView | ApiSuccess<PartView>>("/parts", {
    method: "POST",
    body: input,
    signal: options?.signal,
  });
  return maybeUnwrap(response);
}

/** PUT /api/v1/parts/:id — owner supplier only. */
export async function updatePart(
  id: string,
  input: UpdatePartInput,
  options?: RequestOptions,
): Promise<PartView> {
  const response = await apiRequest<PartView | ApiSuccess<PartView>>(
    `/parts/${encodeURIComponent(id)}`,
    { method: "PUT", body: input, signal: options?.signal },
  );
  return maybeUnwrap(response);
}

/** DELETE /api/v1/parts/:id — soft-deletes when referenced by requests or transactions. */
export async function deletePart(id: string, options?: RequestOptions): Promise<DeletePartResponse> {
  const response = await apiRequest<DeletePartResponse | ApiSuccess<DeletePartResponse>>(
    `/parts/${encodeURIComponent(id)}`,
    { method: "DELETE", signal: options?.signal },
  );
  return maybeUnwrap(response);
}

/** PATCH /api/v1/parts/:id/stock — updates stock and recomputes availabilityStatus. */
export async function updateStock(
  id: string,
  input: StockUpdateInput,
  options?: RequestOptions,
): Promise<PartView> {
  const response = await apiRequest<PartView | ApiSuccess<PartView>>(
    `/parts/${encodeURIComponent(id)}/stock`,
    { method: "PATCH", body: input, signal: options?.signal },
  );
  return maybeUnwrap(response);
}

/** GET /api/v1/parts?supplierId=... helper for a supplier's own inventory. */
export async function listSupplierParts(
  supplierId: string,
  params: Omit<PartListParams, "supplierType"> & { includeInactive?: boolean } = {},
  options?: RequestOptions,
): Promise<PartListResponse> {
  return apiRequest<PartListResponse>("/parts", {
    query: { ...params, supplierId },
    signal: options?.signal,
  });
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

export type { PaginatedResponse };
