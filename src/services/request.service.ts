/**
 * Procurement request lifecycle (section 16).
 * pending -> quoted | accepted | rejected | cancelled
 * quoted  -> accepted | rejected | cancelled
 * accepted -> processing -> completed
 *
 * Accepting a request atomically creates one confirmed Transaction.
 */

import { apiRequest, maybeUnwrap } from "@/lib/api";
import type {
  AcceptRequestInput,
  AcceptRequestResponse,
  ApiSuccess,
  CancelRequestInput,
  CreateRequestInput,
  PaginatedResponse,
  RejectRequestInput,
  RequestListParams,
  RequestOptions,
  RequestStatusUpdateInput,
  RequestView,
  TransactionView,
} from "@/types";

/** POST /api/v1/requests — factory role only. */
export async function createRequest(
  input: CreateRequestInput,
  options?: RequestOptions,
): Promise<RequestView> {
  const response = await apiRequest<RequestView | ApiSuccess<RequestView>>("/requests", {
    method: "POST",
    body: input,
    signal: options?.signal,
  });
  return maybeUnwrap(response);
}

/** GET /api/v1/requests/my — factory's submitted requests. */
export async function listMyRequests(
  params: RequestListParams = {},
  options?: RequestOptions,
): Promise<PaginatedResponse<RequestView>> {
  return apiRequest<PaginatedResponse<RequestView>>("/requests/my", {
    query: params,
    signal: options?.signal,
  });
}

/** GET /api/v1/requests/incoming — supplier's received requests. */
export async function listIncomingRequests(
  params: RequestListParams = {},
  options?: RequestOptions,
): Promise<PaginatedResponse<RequestView>> {
  return apiRequest<PaginatedResponse<RequestView>>("/requests/incoming", {
    query: params,
    signal: options?.signal,
  });
}

/** GET /api/v1/requests/:id — owning factory or supplier only. */
export async function getRequest(id: string, options?: RequestOptions): Promise<RequestView> {
  const response = await apiRequest<RequestView | ApiSuccess<RequestView>>(
    `/requests/${encodeURIComponent(id)}`,
    { signal: options?.signal },
  );
  return maybeUnwrap(response);
}

/**
 * PATCH /api/v1/requests/:id/accept — supplier accepts (directly or after a
 * quote) and the backend creates the confirmed Transaction.
 */
export async function acceptRequest(
  id: string,
  input: AcceptRequestInput = {},
  options?: RequestOptions,
): Promise<AcceptRequestResponse> {
  const response = await apiRequest<AcceptRequestResponse | ApiSuccess<AcceptRequestResponse>>(
    `/requests/${encodeURIComponent(id)}/accept`,
    { method: "PATCH", body: input, signal: options?.signal },
  );
  return maybeUnwrap(response);
}

/** PATCH /api/v1/requests/:id/reject — rejectionReason is mandatory. */
export async function rejectRequest(
  id: string,
  input: RejectRequestInput,
  options?: RequestOptions,
): Promise<RequestView> {
  const response = await apiRequest<RequestView | ApiSuccess<RequestView>>(
    `/requests/${encodeURIComponent(id)}/reject`,
    { method: "PATCH", body: input, signal: options?.signal },
  );
  return maybeUnwrap(response);
}

/**
 * PATCH /api/v1/requests/:id/status — supplier transitions:
 * pending -> quoted (with quotedPrice), accepted -> processing, processing -> completed.
 */
export async function updateRequestStatus(
  id: string,
  input: RequestStatusUpdateInput,
  options?: RequestOptions,
): Promise<RequestView> {
  const response = await apiRequest<RequestView | ApiSuccess<RequestView>>(
    `/requests/${encodeURIComponent(id)}/status`,
    { method: "PATCH", body: input, signal: options?.signal },
  );
  return maybeUnwrap(response);
}

/** PATCH /api/v1/requests/:id/cancel — factory cancels pending or quoted requests. */
export async function cancelRequest(
  id: string,
  input: CancelRequestInput = {},
  options?: RequestOptions,
): Promise<RequestView> {
  const response = await apiRequest<RequestView | ApiSuccess<RequestView>>(
    `/requests/${encodeURIComponent(id)}/cancel`,
    { method: "PATCH", body: input, signal: options?.signal },
  );
  return maybeUnwrap(response);
}

export const requestService = {
  createRequest,
  listMyRequests,
  listIncomingRequests,
  getRequest,
  acceptRequest,
  rejectRequest,
  updateRequestStatus,
  cancelRequest,
};

export type { TransactionView };
