/**
 * Factory-owned profile updates and saved-supplier bookmarks.
 * Mirrors PUT /api/v1/factories/profile and
 * GET / POST / DELETE /api/v1/factories/saved-suppliers (sections 14.2, 16.2).
 */

import { apiRequest, maybeUnwrap } from "@/lib/api";
import type {
  ApiSuccess,
  FactoryProfile,
  RequestOptions,
  SavedSuppliersResponse,
  SavedSupplierView,
  UpdateFactoryProfileInput,
} from "@/types";

/** PUT /api/v1/factories/profile — factory role only. */
export async function updateFactoryProfile(
  input: UpdateFactoryProfileInput,
  options?: RequestOptions,
): Promise<FactoryProfile> {
  const response = await apiRequest<FactoryProfile | ApiSuccess<FactoryProfile>>(
    "/factories/profile",
    { method: "PUT", body: input, signal: options?.signal },
  );
  return maybeUnwrap(response);
}

export async function listSavedSuppliers(options?: RequestOptions): Promise<SavedSupplierView[]> {
  const response = await apiRequest<SavedSupplierView[] | SavedSuppliersResponse | ApiSuccess<SavedSupplierView[]>>(
    "/factories/saved-suppliers",
    { signal: options?.signal },
  );
  if (Array.isArray(response)) return response;
  return response.data;
}

export async function saveSupplier(supplierId: string, options?: RequestOptions): Promise<SavedSupplierView> {
  const response = await apiRequest<SavedSupplierView | ApiSuccess<SavedSupplierView>>(
    "/factories/saved-suppliers",
    { method: "POST", body: { supplierId }, signal: options?.signal },
  );
  return maybeUnwrap(response);
}

export async function unsaveSupplier(supplierId: string, options?: RequestOptions): Promise<void> {
  await apiRequest<unknown>(`/factories/saved-suppliers/${encodeURIComponent(supplierId)}`, {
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
