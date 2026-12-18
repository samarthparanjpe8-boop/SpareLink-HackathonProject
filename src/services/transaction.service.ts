/**
 * Confirmed transaction history (section 16.2).
 * Scoped strictly to the authenticated factory or supplier on the server.
 */

import { apiRequest, maybeUnwrap } from "@/lib/api";
import type {
  ApiSuccess,
  PaginatedResponse,
  RequestOptions,
  TransactionListParams,
  TransactionView,
} from "@/types";

/** GET /api/v1/transactions — filterable, paginated confirmed transactions. */
export async function listTransactions(
  params: TransactionListParams = {},
  options?: RequestOptions,
): Promise<PaginatedResponse<TransactionView>> {
  return apiRequest<PaginatedResponse<TransactionView>>("/transactions", {
    query: params,
    signal: options?.signal,
  });
}

/** GET /api/v1/transactions/:id — ownership verified on the server. */
export async function getTransaction(id: string, options?: RequestOptions): Promise<TransactionView> {
  const response = await apiRequest<TransactionView | ApiSuccess<TransactionView>>(
    `/transactions/${encodeURIComponent(id)}`,
    { signal: options?.signal },
  );
  return maybeUnwrap(response);
}

export const transactionService = { listTransactions, getTransaction };
