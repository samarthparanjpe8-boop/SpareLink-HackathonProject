/**
 * Typed fetch wrapper for the SpareLink REST API.
 *
 * - Base URL comes from NEXT_PUBLIC_API_BASE_URL (includes /api/v1).
 * - Injects `Authorization: Bearer <token>` from localStorage (`sparelink_token`).
 * - Normalises every failure into ApiClientError { message, code, fieldErrors }.
 * - On 401 (for authenticated requests) it clears the stored token and
 *   dispatches `sparelink:unauthorized` so AuthProvider can end the session,
 *   show a session-expired toast and send the user to /login.
 * - On 429 it dispatches `sparelink:rate-limited` so a single rate-limit toast
 *   is surfaced regardless of which service call hit the limit.
 */
import { TOKEN_STORAGE_KEY } from "@/constants/app";
import { ApiClientError, isAbortError } from "@/lib/errors";
const DEFAULT_BASE_URL = "http://localhost:5000/api/v1";
const REQUEST_TIMEOUT_MS = 20_000;
const CONFIGURED_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
export const API_BASE_URL = CONFIGURED_BASE_URL;
export const UNAUTHORIZED_EVENT = "sparelink:unauthorized";
export const RATE_LIMITED_EVENT = "sparelink:rate-limited";
/* ------------------------------------------------------------------ */
/* Token storage                                                       */
/* ------------------------------------------------------------------ */
export function getToken() {
    if (typeof window === "undefined")
        return null;
    try {
        return window.localStorage.getItem(TOKEN_STORAGE_KEY);
    }
    catch {
        return null;
    }
}
export function setToken(token) {
    if (typeof window === "undefined")
        return;
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
}
export function clearToken() {
    if (typeof window === "undefined")
        return;
    try {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
    catch {
        // Storage can be unavailable in private modes; nothing else to clear.
    }
}
export function toQueryString(params) {
    if (!params)
        return "";
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === null || value === "")
            continue;
        if (Array.isArray(value)) {
            if (value.length === 0)
                continue;
            search.set(key, value.join(","));
        }
        else {
            search.set(key, String(value));
        }
    }
    const query = search.toString();
    return query ? `?${query}` : "";
}
function asFieldErrors(value) {
    if (!value || typeof value !== "object")
        return {};
    const result = {};
    for (const [key, raw] of Object.entries(value)) {
        if (Array.isArray(raw)) {
            result[key] = raw.filter((item) => typeof item === "string");
        }
        else if (typeof raw === "string") {
            result[key] = [raw];
        }
        else if (raw && typeof raw === "object" && "_errors" in raw) {
            const nested = raw._errors;
            if (Array.isArray(nested)) {
                result[key] = nested.filter((item) => typeof item === "string");
            }
        }
    }
    return result;
}
function parseErrorPayload(payload, status) {
    const body = (payload && typeof payload === "object" ? payload : {});
    const message = typeof body.message === "string" && body.message.trim().length > 0
        ? body.message
        : typeof body.error === "string" && body.error.trim().length > 0
            ? body.error
            : defaultMessageForStatus(status);
    const fieldErrors = asFieldErrors(body.fieldErrors ?? body.errors);
    const code = typeof body.code === "string" ? body.code : undefined;
    return new ApiClientError(message, {
        status,
        code,
        fieldErrors: fieldErrors,
    });
}
function defaultMessageForStatus(status) {
    switch (status) {
        case 400:
            return "The request was not valid. Please check the details and try again.";
        case 401:
            return "Your session has expired. Please sign in again.";
        case 403:
            return "You do not have permission to perform this action.";
        case 404:
            return "The requested record could not be found.";
        case 409:
            return "This action conflicts with the current state of the record.";
        case 413:
            return "The uploaded file is too large.";
        case 429:
            return "Too many requests. Please wait a moment and try again.";
        default:
            return status >= 500
                ? "The SpareLink server ran into a problem. Please retry in a moment."
                : "Something went wrong. Please try again.";
    }
}
/* ------------------------------------------------------------------ */
/* Core request                                                        */
/* ------------------------------------------------------------------ */
export async function apiRequest(path, options = {}) {
    const { method = "GET", body, query, signal, auth = true, headers: extraHeaders, baseUrl } = options;
    const resolvedBase = (baseUrl ?? API_BASE_URL).replace(/\/+$/, "");
    const url = `${resolvedBase}${path.startsWith("/") ? path : `/${path}`}${toQueryString(query)}`;
    const headers = { Accept: "application/json", ...extraHeaders };
    const sentToken = auth ? getToken() : null;
    if (sentToken)
        headers.Authorization = `Bearer ${sentToken}`;
    let payloadBody;
    if (body instanceof FormData) {
        payloadBody = body;
    }
    else if (body !== undefined) {
        headers["Content-Type"] = "application/json";
        payloadBody = JSON.stringify(body);
    }
    // Combine caller signal with our own timeout guard.
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const onCallerAbort = () => controller.abort();
    if (signal) {
        if (signal.aborted)
            controller.abort();
        else
            signal.addEventListener("abort", onCallerAbort, { once: true });
    }
    let response;
    try {
        response = await fetch(url, {
            method,
            headers,
            body: payloadBody,
            signal: controller.signal,
            cache: "no-store",
        });
    }
    catch (error) {
        if (isAbortError(error)) {
            if (signal?.aborted)
                throw error;
            throw new ApiClientError("The request timed out. Check your connection and retry.", {
                status: 0,
                code: "TIMEOUT",
            });
        }
        throw new ApiClientError("Unable to reach the SpareLink API. Check that the backend is running and that NEXT_PUBLIC_API_BASE_URL is correct.", { status: 0, code: "NETWORK_ERROR" });
    }
    finally {
        clearTimeout(timeoutId);
        signal?.removeEventListener("abort", onCallerAbort);
    }
    const rawText = await response.text();
    let parsed = null;
    if (rawText.length > 0) {
        try {
            parsed = JSON.parse(rawText);
        }
        catch {
            parsed = null;
        }
    }
    if (!response.ok) {
        const apiError = parseErrorPayload(parsed, response.status);
        if (response.status === 401 && auth) {
            clearToken();
            if (typeof window !== "undefined") {
                const detail = { message: apiError.message, hadToken: Boolean(sentToken) };
                window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT, { detail }));
            }
        }
        if (response.status === 429 && typeof window !== "undefined") {
            const detail = { message: apiError.message };
            window.dispatchEvent(new CustomEvent(RATE_LIMITED_EVENT, { detail }));
        }
        throw apiError;
    }
    if (parsed === null) {
        // 204 No Content or an empty body on success.
        return undefined;
    }
    return parsed;
}
/* ------------------------------------------------------------------ */
/* Envelope helpers                                                    */
/* ------------------------------------------------------------------ */
/** Unwraps `{ success: true, data }` returned by single-resource endpoints. */
export function unwrap(payload) {
    return payload.data;
}
/**
 * Tolerates backends that return either `{ success, data }` or the bare
 * resource, so a single endpoint shape change never breaks a page.
 */
export function maybeUnwrap(payload) {
    if (payload !== null &&
        typeof payload === "object" &&
        "success" in payload &&
        "data" in payload &&
        payload.success === true) {
        return payload.data;
    }
    return payload;
}
