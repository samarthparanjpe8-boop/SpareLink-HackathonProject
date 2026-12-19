/** Normalised API error surfaced by every service call. */
export class ApiClientError extends Error {
    status;
    code;
    fieldErrors;
    constructor(message, options) {
        super(message);
        this.name = "ApiClientError";
        this.status = options.status;
        this.code = options.code;
        this.fieldErrors = options.fieldErrors ?? {};
        Object.setPrototypeOf(this, ApiClientError.prototype);
    }
    get isUnauthorized() {
        return this.status === 401;
    }
    get isForbidden() {
        return this.status === 403;
    }
    get isNotFound() {
        return this.status === 404;
    }
    get isRateLimited() {
        return this.status === 429;
    }
    get isNetworkError() {
        return this.status === 0;
    }
}
export function isApiClientError(error) {
    return error instanceof ApiClientError;
}
/** True for fetch/AbortController aborts — callers should ignore these. */
export function isAbortError(error) {
    return ((error instanceof DOMException && error.name === "AbortError") ||
        (error instanceof Error && error.name === "AbortError"));
}
export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
    if (error instanceof ApiClientError)
        return error.message;
    if (error instanceof Error && error.message)
        return error.message;
    return fallback;
}
export function getFieldErrors(error) {
    if (error instanceof ApiClientError)
        return error.fieldErrors;
    return {};
}
/** First human-readable message for a single form field, if any. */
export function getFieldError(error, field) {
    return getFieldErrors(error)[field]?.[0];
}
