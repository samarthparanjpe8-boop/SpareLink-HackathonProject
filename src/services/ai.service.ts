/**
 * SpareLink Intelligence and SpareLink AI Assistant (sections 9, 10, 17).
 *
 * Every forecast/recommendation is a statistical estimate derived on the
 * server from confirmed transactions; responses are explicitly badged as
 * estimates in the UI. Chat product/supplier cards arrive in the structured
 * `cards` array and are never parsed from `reply` text.
 */

import { apiRequest, maybeUnwrap } from "@/lib/api";
import type {
  ApiSuccess,
  ChatConversation,
  ChatHistoryResponse,
  ChatRequest,
  ChatResponse,
  DemandForecastResponse,
  IndustryDemandResponse,
  InsightsPayload,
  ReorderRecommendationsResponse,
  RequestOptions,
  SupplierInsightsResponse,
  TransactionAnalysis,
} from "@/types";

/** GET /api/v1/ai/insights — historical KPIs + top forecasts + summary. */
export async function getInsights(options?: RequestOptions): Promise<InsightsPayload> {
  const response = await apiRequest<InsightsPayload | ApiSuccess<InsightsPayload>>("/ai/insights", {
    signal: options?.signal,
  });
  return maybeUnwrap(response);
}

/** GET /api/v1/ai/transaction-analysis */
export async function getTransactionAnalysis(options?: RequestOptions): Promise<TransactionAnalysis> {
  const response = await apiRequest<TransactionAnalysis | ApiSuccess<TransactionAnalysis>>(
    "/ai/transaction-analysis",
    { signal: options?.signal },
  );
  return maybeUnwrap<TransactionAnalysis>(response);
}

/** GET /api/v1/ai/demand-forecast — Recharts-ready actual vs estimate series. */
export async function getDemandForecast(
  params: { industryId?: string; sparePartId?: string } = {},
  options?: RequestOptions,
): Promise<DemandForecastResponse> {
  return apiRequest<DemandForecastResponse>("/ai/demand-forecast", {
    query: params,
    signal: options?.signal,
  });
}

/** GET /api/v1/ai/reorder-recommendations — factory role. */
export async function getReorderRecommendations(
  options?: RequestOptions,
): Promise<ReorderRecommendationsResponse> {
  return apiRequest<ReorderRecommendationsResponse>("/ai/reorder-recommendations", {
    signal: options?.signal,
  });
}

/** GET /api/v1/ai/industry-demand — privacy-gated (>= 3 contributing factories). */
export async function getIndustryDemand(
  params: { industryId?: string } = {},
  options?: RequestOptions,
): Promise<IndustryDemandResponse> {
  return apiRequest<IndustryDemandResponse>("/ai/industry-demand", {
    query: params,
    signal: options?.signal,
  });
}

/** GET /api/v1/ai/supplier-insights — supplier role. */
export async function getSupplierInsights(options?: RequestOptions): Promise<SupplierInsightsResponse> {
  return apiRequest<SupplierInsightsResponse>("/ai/supplier-insights", {
    signal: options?.signal,
  });
}

/* ------------------------------------------------------------------ */
/* Chat                                                                */
/* ------------------------------------------------------------------ */

/** POST /api/v1/ai/chat — role-aware, tool-calling assistant. */
export async function sendChatMessage(input: ChatRequest, options?: RequestOptions): Promise<ChatResponse> {
  const response = await apiRequest<ChatResponse | ApiSuccess<ChatResponse>>("/ai/chat", {
    method: "POST",
    body: input,
    signal: options?.signal,
  });
  return maybeUnwrap(response);
}

/** GET /api/v1/ai/chat/history — the user's saved conversations. */
export async function getChatHistory(options?: RequestOptions): Promise<ChatConversation[]> {
  const response = await apiRequest<ChatConversation[] | ChatHistoryResponse | ApiSuccess<ChatConversation[]>>(
    "/ai/chat/history",
    { signal: options?.signal },
  );
  if (Array.isArray(response)) return response;
  return response.data;
}

/** DELETE /api/v1/ai/chat/history/:id */
export async function deleteChatConversation(id: string, options?: RequestOptions): Promise<void> {
  await apiRequest<unknown>(`/ai/chat/history/${encodeURIComponent(id)}`, {
    method: "DELETE",
    signal: options?.signal,
  });
}

export const aiService = {
  getInsights,
  getTransactionAnalysis,
  getDemandForecast,
  getReorderRecommendations,
  getIndustryDemand,
  getSupplierInsights,
  sendChatMessage,
  getChatHistory,
  deleteChatConversation,
};
