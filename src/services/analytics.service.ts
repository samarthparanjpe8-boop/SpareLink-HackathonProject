/**
 * Factual analytics (section 20). 100% deterministic database aggregations;
 * predictions and estimates live in ai.service.ts.
 */

import { apiRequest, maybeUnwrap } from "@/lib/api";
import type {
  ApiSuccess,
  FactoryAnalytics,
  RequestOptions,
  SupplierAnalytics,
} from "@/types";

/** GET /api/v1/analytics/factory */
export async function getFactoryAnalytics(options?: RequestOptions): Promise<FactoryAnalytics> {
  const response = await apiRequest<FactoryAnalytics | ApiSuccess<FactoryAnalytics>>(
    "/analytics/factory",
    { signal: options?.signal },
  );
  return maybeUnwrap(response);
}

/** GET /api/v1/analytics/supplier */
export async function getSupplierAnalytics(options?: RequestOptions): Promise<SupplierAnalytics> {
  const response = await apiRequest<SupplierAnalytics | ApiSuccess<SupplierAnalytics>>(
    "/analytics/supplier",
    { signal: options?.signal },
  );
  return maybeUnwrap(response);
}

export const analyticsService = { getFactoryAnalytics, getSupplierAnalytics };
