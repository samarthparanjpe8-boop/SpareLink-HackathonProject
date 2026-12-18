/**
 * Authentication service. Mirrors /api/v1/auth/* (section 14.2).
 * Token persistence lives in src/lib/api.ts under `sparelink_token`.
 */

import { apiRequest, maybeUnwrap } from "@/lib/api";
import type {
  ApiSuccess,
  AuthResponse,
  LoginInput,
  MeResponse,
  RegisterFactoryInput,
  RegisterSupplierInput,
  RequestOptions,
} from "@/types";

export async function login(input: LoginInput, options?: RequestOptions): Promise<AuthResponse> {
  const response = await apiRequest<AuthResponse | ApiSuccess<AuthResponse>>("/auth/login", {
    method: "POST",
    body: input,
    auth: false,
    signal: options?.signal,
  });
  return maybeUnwrap(response);
}

export async function registerFactory(
  input: RegisterFactoryInput,
  options?: RequestOptions,
): Promise<AuthResponse> {
  const response = await apiRequest<AuthResponse | ApiSuccess<AuthResponse>>(
    "/auth/register/factory",
    { method: "POST", body: input, auth: false, signal: options?.signal },
  );
  return maybeUnwrap(response);
}

export async function registerSupplier(
  input: RegisterSupplierInput | FormData,
  options?: RequestOptions,
): Promise<AuthResponse> {
  const response = await apiRequest<AuthResponse | ApiSuccess<AuthResponse>>(
    "/auth/register/supplier",
    { method: "POST", body: input, auth: false, signal: options?.signal },
  );
  return maybeUnwrap(response);
}

/** Hydrates the session from the stored JWT. Requires Authorization header. */
export async function me(options?: RequestOptions): Promise<MeResponse> {
  const response = await apiRequest<MeResponse | ApiSuccess<MeResponse>>("/auth/me", {
    signal: options?.signal,
  });
  return maybeUnwrap(response);
}

export const authService = { login, registerFactory, registerSupplier, me };
