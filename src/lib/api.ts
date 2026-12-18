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
import type { ApiSuccess, FieldErrors } from "@/types";

const DEFAULT_BASE_URL = "http://localhost:5000/api/v1";
const REQUEST_TIMEOUT_MS = 20_000;
const CONFIGURED_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/+$/, "");

export const API_BASE_URL = CONFIGURED_BASE_URL;
export const UNAUTHORIZED_EVENT = "sparelink:unauthorized";
export const RATE_LIMITED_EVENT = "sparelink:rate-limited";

/** `detail` of the window CustomEvent dispatched on `UNAUTHORIZED_EVENT`. */
export interface UnauthorizedEventDetail {
  message: string;
  /** True when the failed request actually carried a bearer token. */
  hadToken: boolean;
}

/** `detail` of the window CustomEvent dispatched on `RATE_LIMITED_EVENT`. */
export interface RateLimitedEventDetail {
  message: string;
}

/* ------------------------------------------------------------------ */
/* Token storage                                                       */
/* ------------------------------------------------------------------ */

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearToken(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Storage can be unavailable in private modes; nothing else to clear.
  }
}

/* ------------------------------------------------------------------ */
/* Query strings                                                       */
/* ------------------------------------------------------------------ */

export type QueryValue = string | number | boolean | null | undefined | readonly (string | number)[];

export function toQueryString(params?: object): string {
  if (!params) return "";
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params as Record<string, QueryValue>)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      if (value.length === 0) continue;
      search.set(key, value.join(","));
    } else {
      search.set(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

/* ------------------------------------------------------------------ */
/* Request options                                                     */
/* ------------------------------------------------------------------ */

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** JSON body, FormData, or undefined. */
  body?: unknown;
  query?: object;
  signal?: AbortSignal;
  /** Set false for public endpoints that must not send a stale token. */
  auth?: boolean;
  headers?: Record<string, string>;
}

/* ------------------------------------------------------------------ */
/* Error parsing                                                       */
/* ------------------------------------------------------------------ */

interface ErrorBody {
  message?: unknown;
  error?: unknown;
  code?: unknown;
  fieldErrors?: unknown;
  errors?: unknown;
}

function asFieldErrors(value: unknown): Record<string, string[]> {
  if (!value || typeof value !== "object") return {};
  const result: Record<string, string[]> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (Array.isArray(raw)) {
      result[key] = raw.filter((item): item is string => typeof item === "string");
    } else if (typeof raw === "string") {
      result[key] = [raw];
    } else if (raw && typeof raw === "object" && "_errors" in raw) {
      const nested = (raw as { _errors?: unknown })._errors;
      if (Array.isArray(nested)) {
        result[key] = nested.filter((item): item is string => typeof item === "string");
      }
    }
  }
  return result;
}

function parseErrorPayload(payload: unknown, status: number): ApiClientError {
  const body = (payload && typeof payload === "object" ? payload : {}) as ErrorBody;
  const message =
    typeof body.message === "string" && body.message.trim().length > 0
      ? body.message
      : typeof body.error === "string" && body.error.trim().length > 0
        ? body.error
        : defaultMessageForStatus(status);
  const fieldErrors: FieldErrors = asFieldErrors(body.fieldErrors ?? body.errors);
  const code = typeof body.code === "string" ? body.code : undefined;
  return new ApiClientError(message, {
    status,
    code,
    fieldErrors: fieldErrors as Record<string, string[]>,
  });
}

function defaultMessageForStatus(status: number): string {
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

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { method = "GET", body, query, signal, auth = true, headers: extraHeaders } = options;
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}${toQueryString(query)}`;

  const headers: Record<string, string> = { Accept: "application/json", ...extraHeaders };
  const sentToken = auth ? getToken() : null;
  if (sentToken) headers.Authorization = `Bearer ${sentToken}`;

  let payloadBody: BodyInit | undefined;
  if (body instanceof FormData) {
    payloadBody = body;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payloadBody = JSON.stringify(body);
  }

  // Combine caller signal with our own timeout guard.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const onCallerAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", onCallerAbort, { once: true });
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: payloadBody,
      signal: controller.signal,
      cache: "no-store",
    });
  } catch (error) {
    if (isAbortError(error)) {
      if (signal?.aborted) throw error;
      throw new ApiClientError("The request timed out. Check your connection and retry.", {
        status: 0,
        code: "TIMEOUT",
      });
    }
    throw new ApiClientError(
      "Unable to reach the SpareLink API. Check that the backend is running and that NEXT_PUBLIC_API_BASE_URL is correct.",
      { status: 0, code: "NETWORK_ERROR" },
    );
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", onCallerAbort);
  }

  const rawText = await response.text();
  let parsed: unknown = null;
  if (rawText.length > 0) {
    try {
      parsed = JSON.parse(rawText) as unknown;
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const apiError = parseErrorPayload(parsed, response.status);
    if (response.status === 401 && auth) {
      clearToken();
      if (typeof window !== "undefined") {
        const detail: UnauthorizedEventDetail = { message: apiError.message, hadToken: Boolean(sentToken) };
        window.dispatchEvent(new CustomEvent<UnauthorizedEventDetail>(UNAUTHORIZED_EVENT, { detail }));
      }
    }
    if (response.status === 429 && typeof window !== "undefined") {
      const detail: RateLimitedEventDetail = { message: apiError.message };
      window.dispatchEvent(new CustomEvent<RateLimitedEventDetail>(RATE_LIMITED_EVENT, { detail }));
    }
    throw apiError;
  }

  if (parsed === null) {
    // 204 No Content or an empty body on success.
    return undefined as T;
  }

  return parsed as T;
}

/* ------------------------------------------------------------------ */
/* Envelope helpers                                                    */
/* ------------------------------------------------------------------ */

/** Unwraps `{ success: true, data }` returned by single-resource endpoints. */
export function unwrap<T>(payload: ApiSuccess<T>): T {
  return payload.data;
}

/**
 * Tolerates backends that return either `{ success, data }` or the bare
 * resource, so a single endpoint shape change never breaks a page.
 */
export function maybeUnwrap<T>(payload: T | ApiSuccess<T>): T {
  if (
    payload !== null &&
    typeof payload === "object" &&
    "success" in payload &&
    "data" in payload &&
    (payload as ApiSuccess<T>).success === true
  ) {
    return (payload as ApiSuccess<T>).data;
  }
  return payload as T;
}
