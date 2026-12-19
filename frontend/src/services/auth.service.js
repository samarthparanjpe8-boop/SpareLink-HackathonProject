/**
 * Authentication service. Mirrors /api/v1/auth/* (section 14.2).
 * Token persistence lives in src/lib/api.ts under `sparelink_token`.
 */
import { apiRequest, maybeUnwrap } from "@/lib/api";
export async function login(input, options) {
    const response = await apiRequest("/auth/login", {
        method: "POST",
        body: input,
        auth: false,
        signal: options?.signal,
    });
    return maybeUnwrap(response);
}
export async function registerFactory(input, options) {
    const response = await apiRequest("/auth/register/factory", { method: "POST", body: input, auth: false, signal: options?.signal });
    return maybeUnwrap(response);
}
export async function registerSupplier(input, options) {
    const response = await apiRequest("/auth/register/supplier", { method: "POST", body: input, auth: false, signal: options?.signal });
    return maybeUnwrap(response);
}
/** Hydrates the session from the stored JWT. Requires Authorization header. */
export async function me(options) {
    const response = await apiRequest("/auth/me", {
        signal: options?.signal,
    });
    return maybeUnwrap(response);
}
export async function forgotPassword(email, options) {
    return apiRequest("/auth/forgot-password", {
        method: "POST",
        body: { email },
        auth: false,
        signal: options?.signal,
    });
}
export async function resetPassword(token, password, options) {
    return apiRequest(`/auth/reset-password/${encodeURIComponent(token)}`, {
        method: "POST",
        body: { password },
        auth: false,
        signal: options?.signal,
    });
}
export const authService = { login, registerFactory, registerSupplier, me, forgotPassword, resetPassword };
