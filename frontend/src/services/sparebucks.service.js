import { API_BASE_URL, apiRequest, unwrap } from "@/lib/api";
import { makeIdempotencyKey } from "@/lib/sparebucksMoney";

/**
 * SpareBucks backend endpoints live under `/api/*` (alongside existing `/api/v1/*`).
 * Strip only a trailing `/v1` segment from NEXT_PUBLIC_API_BASE_URL so both local
 * and Render URLs resolve cleanly with zero duplicated env config.
 */
export const SPAREBUCKS_API_BASE = API_BASE_URL.replace(/\/v1$/, "");

function sbRequest(path, options = {}) {
    return apiRequest(path, { ...options, baseUrl: SPAREBUCKS_API_BASE });
}

function idempotencyHeader(key, prefix) {
    return { "Idempotency-Key": key || makeIdempotencyKey(prefix) };
}

export async function getWallet(options = {}) {
    return unwrap(await sbRequest("/wallet", { signal: options.signal }));
}

export async function getWalletSummary(options = {}) {
    return unwrap(await sbRequest("/wallet/summary", { signal: options.signal }));
}

export async function listWalletTransactions(query = {}, options = {}) {
    return sbRequest("/wallet/transactions", { query, signal: options.signal });
}

export async function addFunds(payload, options = {}) {
    const key = payload?.idempotencyKey || makeIdempotencyKey("topup");
    return unwrap(
        await sbRequest("/wallet/add-funds", {
            method: "POST",
            body: { ...payload, idempotencyKey: key },
            headers: idempotencyHeader(key, "topup"),
            signal: options.signal,
        })
    );
}

export async function payMarketplaceOrder(payload, options = {}) {
    const key = payload?.idempotencyKey || makeIdempotencyKey("pay");
    return unwrap(
        await sbRequest("/wallet/pay", {
            method: "POST",
            body: { ...payload, idempotencyKey: key },
            headers: idempotencyHeader(key, "pay"),
            signal: options.signal,
        })
    );
}

export async function getMarketplaceOrder(orderId, options = {}) {
    return unwrap(
        await sbRequest(`/marketplace/orders/${encodeURIComponent(orderId)}`, {
            signal: options.signal,
        })
    );
}

export async function listDealerTransactions(query = {}, options = {}) {
    return sbRequest("/dealer/transactions", { query, signal: options.signal });
}

export async function getDealerTransaction(transactionId, options = {}) {
    return unwrap(
        await sbRequest(`/dealer/transactions/${encodeURIComponent(transactionId)}`, {
            signal: options.signal,
        })
    );
}

export async function setDealerPreference(transactionId, payload, options = {}) {
    const key = payload?.idempotencyKey || makeIdempotencyKey("pref");
    return unwrap(
        await sbRequest(`/dealer/transactions/${encodeURIComponent(transactionId)}/preference`, {
            method: "POST",
            body: { ...payload, idempotencyKey: key },
            headers: idempotencyHeader(key, "pref"),
            signal: options.signal,
        })
    );
}

export async function listDealerSettlements(query = {}, options = {}) {
    return sbRequest("/dealer/settlements", { query, signal: options.signal });
}

export async function requestBankSettlement(payload, options = {}) {
    const key = payload?.idempotencyKey || makeIdempotencyKey("stl");
    return unwrap(
        await sbRequest("/dealer/settlements/request", {
            method: "POST",
            body: { ...payload, idempotencyKey: key },
            headers: idempotencyHeader(key, "stl"),
            signal: options.signal,
        })
    );
}

export async function listBankAccounts(options = {}) {
    return unwrap(await sbRequest("/bank-accounts", { signal: options.signal }));
}

export async function addBankAccount(payload, options = {}) {
    return unwrap(
        await sbRequest("/bank-accounts", {
            method: "POST",
            body: payload,
            signal: options.signal,
        })
    );
}

export async function verifyBankAccount(bankAccountId, options = {}) {
    return unwrap(
        await sbRequest(`/bank-accounts/${encodeURIComponent(bankAccountId)}/verify`, {
            method: "POST",
            signal: options.signal,
        })
    );
}

export async function deleteBankAccount(bankAccountId, options = {}) {
    return unwrap(
        await sbRequest(`/bank-accounts/${encodeURIComponent(bankAccountId)}`, {
            method: "DELETE",
            signal: options.signal,
        })
    );
}

export async function listPurchaseApprovals(query = {}, options = {}) {
    return sbRequest("/purchase-approvals", { query, signal: options.signal });
}
