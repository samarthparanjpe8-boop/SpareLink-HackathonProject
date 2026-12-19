/**
 * Confirmed transaction history (section 16.2).
 * Scoped strictly to the authenticated factory or supplier on the server.
 */
import { apiRequest, maybeUnwrap } from "@/lib/api";
/** GET /api/v1/transactions — filterable, paginated confirmed transactions. */
export async function listTransactions(params = {}, options) {
    return apiRequest("/transactions", {
        query: params,
        signal: options?.signal,
    });
}
/** GET /api/v1/transactions/:id — ownership verified on the server. */
export async function getTransaction(id, options) {
    const response = await apiRequest(`/transactions/${encodeURIComponent(id)}`, { signal: options?.signal });
    return maybeUnwrap(response);
}
export const transactionService = { listTransactions, getTransaction };
