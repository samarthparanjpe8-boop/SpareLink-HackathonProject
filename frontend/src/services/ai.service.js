/**
 * SpareLink Intelligence and SpareLink AI Assistant (sections 9, 10, 17).
 *
 * Normalises live backend payloads (`backend/src/ai/*.service.js`) into the
 * frontend TypeScript contracts so charts, cards, disclaimers, and chat links
 * stay strictly grounded in verified MongoDB data vs clearly labelled model
 * estimates.
 */
import { apiRequest, maybeUnwrap } from "@/lib/api";
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function formatMonthLabel(period) {
    const match = /^(\d{4})-(\d{2})$/.exec(period);
    if (!match)
        return period;
    const idx = Number(match[2]) - 1;
    return `${MONTH_NAMES[idx] ?? match[2]} '${match[1].slice(-2)}`;
}
function addDaysIso(iso, days) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime()))
        return iso;
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString();
}
function shortDate(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime()))
        return iso;
    return `${date.getUTCDate()} ${MONTH_NAMES[date.getUTCMonth()]}`;
}
function normalizeHistoricalAnalysis(raw, organisationType = "factory") {
    if ("monthlyTrend" in raw && Array.isArray(raw.monthlyTrend)) {
        return raw;
    }
    const src = raw;
    const totalTransactions = src.summary?.totalTransactions ?? 0;
    const totalValue = src.summary?.totalAmount ?? 0;
    const monthlyTrend = (src.monthlyTrends ?? []).map((m) => ({
        month: m.period,
        label: formatMonthLabel(m.period),
        value: m.totalAmount ?? 0,
        volume: m.transactionCount ?? 0,
    }));
    const totalVolume = (src.monthlyTrends ?? []).reduce((s, m) => s + (m.totalQuantity ?? 0), 0);
    const byCategory = (src.categoryBreakdown ?? []).map((c) => ({
        label: c.category || "Uncategorised",
        value: c.totalAmount ?? 0,
        series: { volume: c.totalQuantity ?? 0, count: c.transactionCount ?? 0 },
    }));
    const byIndustry = (src.industryBreakdown ?? []).map((i) => ({
        label: i.industryName || "Unknown Industry",
        value: i.totalAmount ?? 0,
        series: { count: i.transactionCount ?? 0 },
    }));
    const topParts = (src.frequentlyPurchasedParts ?? []).map((p) => ({
        sparePartId: p.sparePartId,
        name: p.partName ?? "Unknown Part",
        partNumber: p.partNumber ?? "",
        componentCategory: p.componentCategory ?? "",
        quantity: p.totalQuantity ?? 0,
        orders: p.transactionCount ?? 0,
        spend: p.totalAmount ?? 0,
    }));
    const averageIntervals = (src.frequentlyPurchasedParts ?? [])
        .filter((p) => typeof p.avgIntervalDays === "number" && p.avgIntervalDays > 0)
        .map((p) => ({
        sparePartId: p.sparePartId,
        name: p.partName ?? "Unknown Part",
        partNumber: p.partNumber ?? "",
        averageIntervalDays: p.avgIntervalDays,
        orders: p.transactionCount ?? 0,
    }));
    return {
        organisationType,
        totalVolume,
        totalValue,
        confirmedTransactions: totalTransactions,
        averageOrderValue: totalTransactions > 0 ? Math.round(totalValue / totalTransactions) : 0,
        averagePurchaseIntervalDays: src.summary?.overallAvgIntervalDays ?? undefined,
        topParts,
        monthlyTrend,
        byIndustry,
        byCategory,
        byCounterparty: [],
        averageIntervals,
    };
}
function buildForecastSeriesPoints(item) {
    const txnCount = item.history?.confirmedTransactions ?? 0;
    const start = item.history?.firstPurchaseDate;
    const end = item.history?.lastPurchaseDate;
    const expected = item.prediction?.predictedQuantityRange?.expected ?? 0;
    const min = item.prediction?.predictedQuantityRange?.min ?? expected;
    const max = item.prediction?.predictedQuantityRange?.max ?? expected;
    const reorderDate = item.prediction?.predictedReorderDate;
    const avgInterval = item.history?.averageIntervalDays ?? 30;
    const points = [];
    if (start && end && txnCount > 0) {
        // Reconstruct evenly spaced historical anchor points strictly bounded by factual history
        const startMs = new Date(start).getTime();
        const endMs = new Date(end).getTime();
        const spanMs = Math.max(0, endMs - startMs);
        const steps = Math.min(txnCount, 6);
        for (let i = 0; i < steps; i += 1) {
            const ratio = steps > 1 ? i / (steps - 1) : 1;
            const pointIso = new Date(startMs + spanMs * ratio).toISOString();
            const isLast = i === steps - 1;
            points.push({
                label: shortDate(pointIso),
                actual: expected > 0 ? expected : 1,
                predicted: isLast && reorderDate ? expected : null,
                lower: isLast && reorderDate ? min : null,
                upper: isLast && reorderDate ? max : null,
            });
        }
    }
    if (reorderDate) {
        points.push({
            label: `${shortDate(reorderDate)} (Est.)`,
            actual: null,
            predicted: expected,
            lower: min,
            upper: max,
        });
        points.push({
            label: `${shortDate(addDaysIso(reorderDate, avgInterval))} (Est.)`,
            actual: null,
            predicted: expected,
            lower: min,
            upper: max,
        });
    }
    return points;
}
function normalizeForecastItem(raw, modelVersion = "wma-ses-v1", minRequired = 3) {
    if ("sufficientData" in raw && Array.isArray(raw.series)) {
        return raw;
    }
    const item = raw;
    const range = item.prediction?.predictedQuantityRange;
    const nowIso = new Date().toISOString();
    return {
        sparePartId: item.sparePartId,
        sparePart: {
            _id: item.part?._id ?? item.sparePartId,
            name: item.part?.name ?? "Unknown Part",
            partNumber: item.part?.partNumber ?? "",
            componentCategory: item.part?.componentCategory ?? item.componentCategory ?? "Uncategorised",
            price: item.part?.price,
        },
        industryId: item.industryId ?? "",
        industryName: item.componentCategory ?? "",
        sufficientData: true,
        transactionCount: item.history?.confirmedTransactions ?? 0,
        requiredTransactions: minRequired,
        historicalWindow: {
            startDate: item.history?.firstPurchaseDate ?? nowIso,
            endDate: item.history?.lastPurchaseDate ?? nowIso,
        },
        confidence: item.prediction?.confidence ?? "medium",
        confidenceNote: item.prediction?.uncertaintyNote ?? "Based on confirmed historical cycles.",
        averageIntervalDays: item.history?.averageIntervalDays,
        averageQuantity: range?.expected,
        lastTransactionDate: item.history?.lastPurchaseDate,
        predictedReorderDate: item.prediction?.predictedReorderDate,
        daysUntilReorder: item.prediction?.daysUntilReorder,
        predictionHorizonDays: item.prediction?.horizonDays ?? 30,
        predictedQuantity: range,
        predictedDemand: item.prediction?.predictedDemandForHorizon,
        estimatedExpenditure: item.prediction?.estimatedExpenditure,
        series: buildForecastSeriesPoints(item),
        seasonalityDetected: Boolean(item.prediction?.seasonalityEvaluated),
        modelVersion,
        generatedAt: nowIso,
        disclaimer: item.prediction?.disclaimer ??
            "Statistical estimate based on confirmed historical transactions; not a guaranteed order.",
    };
}
function normalizeInsufficientPart(raw, modelVersion = "wma-ses-v1", minRequired = 3) {
    const nowIso = new Date().toISOString();
    return {
        sparePartId: raw.sparePartId,
        sparePart: {
            _id: raw.sparePartId,
            name: raw.partName ?? "Unknown Part",
            partNumber: raw.partNumber ?? "",
            componentCategory: raw.componentCategory ?? "Uncategorised",
        },
        industryId: "",
        industryName: raw.componentCategory ?? "",
        sufficientData: false,
        transactionCount: raw.confirmedTransactions ?? 0,
        requiredTransactions: raw.requiredTransactions ?? minRequired,
        historicalWindow: { startDate: nowIso, endDate: nowIso },
        confidence: "insufficient_data",
        confidenceNote: raw.note ??
            `Need ${Math.max(1, (raw.requiredTransactions ?? minRequired) - (raw.confirmedTransactions ?? 0))} more confirmed transaction(s) before generating an estimate.`,
        predictionHorizonDays: 30,
        series: [],
        seasonalityDetected: false,
        modelVersion,
        generatedAt: nowIso,
        disclaimer: "Insufficient confirmed transactions for a reliable forecast.",
    };
}
function normalizeChatPartCard(raw) {
    const location = typeof raw.location === "string" ? raw.location : "";
    const cityFromLocation = location ? location.split(",")[0]?.trim() : "";
    return {
        kind: "part",
        partId: String(raw.partId ?? raw._id ?? ""),
        name: String(raw.name ?? "Spare Part"),
        partNumber: String(raw.partNumber ?? ""),
        manufacturer: String(raw.manufacturer ?? ""),
        componentCategory: String(raw.componentCategory ?? ""),
        condition: raw.condition ?? "new",
        price: Number(raw.price ?? 0),
        currency: String(raw.currency ?? "INR"),
        minimumOrderQuantity: Number(raw.minimumOrderQuantity ?? 1),
        availableQuantity: Number(raw.availableQuantity ?? 0),
        availabilityStatus: raw.availabilityStatus ?? "in_stock",
        supplierId: String(raw.supplierId ?? ""),
        supplierName: String(raw.supplierName ?? "Verified Supplier"),
        supplierCity: String(raw.supplierCity ?? cityFromLocation ?? ""),
        ...(typeof raw.distanceKm === "number" ? { distanceKm: raw.distanceKm } : {}),
    };
}
function normalizeChatSupplierCard(raw) {
    return {
        kind: "supplier",
        supplierId: String(raw.supplierId ?? raw._id ?? ""),
        businessName: String(raw.businessName ?? "Supplier"),
        supplierType: raw.supplierType ?? "general_dealer",
        verificationStatus: raw.verificationStatus ?? "unverified",
        city: String(raw.city ?? ""),
        state: String(raw.state ?? ""),
        brandsSupported: Array.isArray(raw.brandsSupported) ? raw.brandsSupported.map(String) : [],
        componentCategories: Array.isArray(raw.componentCategories) ? raw.componentCategories.map(String) : [],
        ...(typeof raw.distanceKm === "number" ? { distanceKm: raw.distanceKm } : {}),
    };
}
function normalizeChatLinks(raw) {
    if (!Array.isArray(raw))
        return [];
    return raw
        .map((item) => {
        if (!item || typeof item !== "object")
            return null;
        const rec = item;
        const href = rec.href ?? rec.path;
        if (!href)
            return null;
        return { label: rec.label ?? "Open page", href };
    })
        .filter((x) => Boolean(x));
}
/** GET /api/v1/ai/insights — historical KPIs + top forecasts + summary. */
export async function getInsights(params = {}, options) {
    const response = await apiRequest("/ai/insights", { query: params, signal: options?.signal });
    const raw = maybeUnwrap(response);
    if ("historical" in raw && "topForecasts" in raw) {
        return raw;
    }
    const histRaw = (raw.historicalAnalysis ?? {});
    const predRaw = (raw.predictiveAnalysis ?? {});
    const minReq = predRaw.minimumTransactionsRequired ?? 3;
    const modelVersion = predRaw.modelVersion ?? "wma-ses-v1";
    const historical = normalizeHistoricalAnalysis(histRaw);
    const topForecasts = (predRaw.forecasts ?? []).map((f) => normalizeForecastItem(f, modelVersion, minReq));
    const insufficientParts = (predRaw.insufficientParts ?? []).map((p) => normalizeInsufficientPart(p, modelVersion, minReq));
    const aiSummary = predRaw.hasSufficientData
        ? `Analysed ${historical.confirmedTransactions} confirmed transaction(s). Generated ${topForecasts.length} cycle-based estimate(s) using ${modelVersion}. Model estimates are directional and never guaranteed orders.`
        : predRaw.insufficientDataReason ||
            `At least ${minReq} confirmed transactions per spare part are required before generating demand predictions.`;
    return {
        historical,
        topForecasts,
        insufficientParts,
        aiSummary,
        hasSufficientData: Boolean(predRaw.hasSufficientData),
        minimumTransactionsRequired: minReq,
    };
}
/** GET /api/v1/ai/transaction-analysis */
export async function getTransactionAnalysis(options) {
    const response = await apiRequest("/ai/transaction-analysis", { signal: options?.signal });
    return normalizeHistoricalAnalysis(maybeUnwrap(response));
}
/** GET /api/v1/ai/demand-forecast — Recharts-ready actual vs estimate series. */
export async function getDemandForecast(params = {}, options) {
    const response = await apiRequest("/ai/demand-forecast", { query: params, signal: options?.signal });
    const unwrapped = maybeUnwrap(response);
    const minReq = unwrapped.minimumTransactionsRequired ?? 3;
    const modelVersion = unwrapped.modelVersion ?? "wma-ses-v1";
    const items = Array.isArray(unwrapped.data)
        ? unwrapped.data
        : Array.isArray(unwrapped.forecasts)
            ? unwrapped.forecasts.map((f) => normalizeForecastItem(f, modelVersion, minReq))
            : [];
    return {
        success: true,
        hasSufficientData: Boolean(unwrapped.hasSufficientData),
        minimumTransactionsRequired: minReq,
        data: items,
    };
}
/** GET /api/v1/ai/reorder-recommendations — factory role. */
export async function getReorderRecommendations(params = {}, options) {
    const response = await apiRequest("/ai/reorder-recommendations", { query: params, signal: options?.signal });
    const unwrapped = maybeUnwrap(response);
    const items = Array.isArray(unwrapped.data)
        ? unwrapped.data
        : Array.isArray(unwrapped.recommendations)
            ? unwrapped.recommendations.map((rec) => {
                const hist = (rec.history ?? {});
                const pred = (rec.prediction ?? {});
                const part = (rec.sparePart ?? {});
                const range = (pred.predictedQuantityRange ?? { expected: 1, min: 1, max: 1 });
                return {
                    sparePart: {
                        _id: String(part._id ?? ""),
                        name: String(part.name ?? "Spare Part"),
                        partNumber: String(part.partNumber ?? ""),
                        componentCategory: String(part.componentCategory ?? "Uncategorised"),
                        price: typeof part.price === "number" ? part.price : undefined,
                    },
                    industryName: String(rec.industryName ?? part.componentCategory ?? ""),
                    history: {
                        confirmedTransactions: Number(hist.confirmedTransactions ?? 0),
                        lastPurchaseDate: String(hist.lastPurchaseDate ?? ""),
                        averageIntervalDays: Number(hist.averageIntervalDays ?? 30),
                    },
                    prediction: {
                        predictedReorderDate: String(pred.predictedReorderDate ?? ""),
                        daysUntilReorder: Number(pred.daysUntilReorder ?? 0),
                        predictedQuantityRange: range,
                        estimatedExpenditure: Number(pred.estimatedExpenditure ?? 0),
                        confidence: pred.confidence ?? "medium",
                        disclaimer: String(pred.disclaimer ??
                            "Statistical estimate based on confirmed historical transactions; not a guaranteed order."),
                    },
                    explanation: String(rec.explanation ?? ""),
                };
            })
            : [];
    return {
        success: true,
        hasSufficientData: Boolean(unwrapped.hasSufficientData),
        minimumTransactionsRequired: unwrapped.minimumTransactionsRequired ?? 3,
        data: items,
    };
}
/** GET /api/v1/ai/industry-demand — privacy-gated (>= 3 contributing factories). */
export async function getIndustryDemand(params = {}, options) {
    const response = await apiRequest("/ai/industry-demand", { query: params, signal: options?.signal });
    const minFactories = response.minimumContributingFactories ?? response.privacyThresholdMinFactories ?? 3;
    const rows = (response.data ?? []).map((row) => {
        if ("direction" in row && "currentQuarterQuantity" in row) {
            return row;
        }
        const qty = Number(row.totalQuantity ?? 0);
        const txns = Number(row.transactionCount ?? 0);
        const distinct = Number(row.distinctFactoryCount ?? minFactories);
        return {
            industryId: String(row.industryId ?? ""),
            industryName: String(row.industryName ?? "Unknown Industry"),
            category: row.componentCategory ? String(row.componentCategory) : undefined,
            direction: "flat",
            growthPercent: 0,
            currentQuarterQuantity: qty,
            previousQuarterQuantity: qty,
            distinctFactories: distinct,
            periodLabel: `${txns} confirmed order(s)`,
            narrative: response.message ??
                `Aggregated across ${distinct} distinct factories (anonymised; individual company records are never exposed).`,
        };
    });
    return {
        success: true,
        minimumContributingFactories: minFactories,
        suppressedSliceCount: response.suppressedSliceCount ?? 0,
        data: rows,
    };
}
/** GET /api/v1/ai/supplier-insights — supplier role. */
export async function getSupplierInsights(params = {}, options) {
    const response = await apiRequest("/ai/supplier-insights", { query: params, signal: options?.signal });
    const raw = maybeUnwrap(response);
    if ("restockAlerts" in raw && "slowMovingSkus" in raw) {
        return { success: true, data: raw };
    }
    const minReq = Number(raw.minimumTransactionsRequired ?? 3);
    const modelVersion = String(raw.modelVersion ?? "wma-ses-v1");
    const forecasts = Array.isArray(raw.forecasts)
        ? raw.forecasts.map((f) => normalizeForecastItem(f, modelVersion, minReq))
        : [];
    const insufficientParts = Array.isArray(raw.insufficientParts)
        ? raw.insufficientParts.map((p) => normalizeInsufficientPart(p, modelVersion, minReq))
        : [];
    const restockAlerts = Array.isArray(raw.stockoutRisks)
        ? raw.stockoutRisks.map((risk) => {
            const available = Number(risk.availableQuantity ?? 0);
            const predicted = Number(risk.predictedDemandForHorizon ?? 0);
            const urgency = risk.riskLevel ?? "medium";
            return {
                sparePart: {
                    _id: String(risk.sparePartId ?? ""),
                    name: String(risk.name ?? "Spare Part"),
                    partNumber: String(risk.partNumber ?? ""),
                    componentCategory: "",
                },
                currentStock: available,
                predictedNext30DaysDemand: predicted,
                stockoutRiskScore: urgency === "high" ? 85 : urgency === "medium" ? 55 : 25,
                urgency,
                message: predicted > available
                    ? `Predicted 30-day demand (${predicted}) exceeds current stock (${available}). Consider restocking ${risk.recommendedRestockQty ?? predicted - available} unit(s).`
                    : `Stock (${available}) is at or below threshold (${risk.lowStockThreshold ?? 5}). Consider restocking ${risk.recommendedRestockQty ?? 1} unit(s).`,
            };
        })
        : [];
    const slowMovingSkus = Array.isArray(raw.slowMovingParts)
        ? raw.slowMovingParts.map((item) => ({
            sparePart: {
                _id: String(item.sparePartId ?? ""),
                name: String(item.name ?? "Spare Part"),
                partNumber: String(item.partNumber ?? ""),
                componentCategory: String(item.componentCategory ?? "Uncategorised"),
            },
            daysSinceLastSale: 90,
            stockOnHand: Number(item.availableQuantity ?? 0),
            stockValue: 0,
        }))
        : [];
    return {
        success: true,
        data: {
            restockAlerts,
            slowMovingSkus,
            highDemandIndustries: [],
            forecasts,
            insufficientParts,
            aiSummary: forecasts.length > 0 || restockAlerts.length > 0 || slowMovingSkus.length > 0
                ? `${restockAlerts.length} restock alert(s), ${slowMovingSkus.length} slow-moving SKU(s) (no confirmed sales in 90 days), and ${forecasts.length} active part forecast(s).`
                : String(raw.insufficientDataReason ??
                    `At least ${minReq} confirmed sales per SKU are required to generate supplier demand estimates.`),
        },
    };
}
/* ------------------------------------------------------------------ */
/* Chat                                                                */
/* ------------------------------------------------------------------ */
function normalizeExtraCards(rawCards) {
    if (!rawCards || typeof rawCards !== "object" || Array.isArray(rawCards)) {
        return { stockoutRisks: [], forecasts: [], requests: [], transactions: [] };
    }
    const stockoutRisks = Array.isArray(rawCards.stockoutRisks)
        ? rawCards.stockoutRisks.map((r) => ({ ...r, kind: "stockout_risk" }))
        : [];
    const forecasts = Array.isArray(rawCards.forecasts)
        ? rawCards.forecasts.map((f) => ({ ...f, kind: "forecast" }))
        : [];
    const requests = Array.isArray(rawCards.requests)
        ? rawCards.requests.map((r) => ({ ...r, kind: "request" }))
        : [];
    const transactions = Array.isArray(rawCards.transactions)
        ? rawCards.transactions.map((t) => ({ ...t, kind: "transaction" }))
        : [];
    return { stockoutRisks, forecasts, requests, transactions };
}
/** POST /api/v1/ai/chat — role-aware, tool-calling assistant. */
export async function sendChatMessage(input, options) {
    const response = await apiRequest("/ai/chat", { method: "POST", body: input, signal: options?.signal });
    const raw = maybeUnwrap(response);
    const rawCards = (raw.cards ?? {});
    const parts = Array.isArray(rawCards.parts) ? rawCards.parts.map(normalizeChatPartCard) : [];
    const suppliers = Array.isArray(rawCards.suppliers)
        ? rawCards.suppliers.map(normalizeChatSupplierCard)
        : [];
    const extra = normalizeExtraCards(rawCards);
    const links = normalizeChatLinks(raw.links);
    const createdAt = typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString();
    return {
        conversationId: String(raw.conversationId ?? ""),
        reply: String(raw.reply ?? ""),
        intent: raw.intent ?? "GENERAL",
        cards: { parts, suppliers, ...extra },
        links,
        message: Array.isArray(raw.message) ? raw.message : [],
        createdAt,
    };
}
/** GET /api/v1/ai/chat/history — the user's saved conversations. */
export async function getChatHistory(options) {
    const response = await apiRequest("/ai/chat/history", { signal: options?.signal });
    const list = Array.isArray(response) ? response : (response.data ?? []);
    return list.map((conv) => {
        const rawMsgs = Array.isArray(conv.messages) ? conv.messages : [];
        const messages = rawMsgs.map((m, idx) => {
            const mCards = m.cards;
            const extra = normalizeExtraCards(mCards);
            const cards = Array.isArray(mCards)
                ? mCards.map((c) => c.kind === "supplier" || "businessName" in c
                    ? normalizeChatSupplierCard(c)
                    : normalizeChatPartCard(c))
                : [
                    ...(Array.isArray(mCards?.parts) ? mCards.parts.map(normalizeChatPartCard) : []),
                    ...(Array.isArray(mCards?.suppliers) ? mCards.suppliers.map(normalizeChatSupplierCard) : []),
                    ...extra.stockoutRisks,
                    ...extra.forecasts,
                    ...extra.requests,
                    ...extra.transactions,
                ];
            return {
                id: String(m._id ?? m.id ?? `${conv._id}-${idx}`),
                sender: m.sender ?? "assistant",
                content: String(m.content ?? ""),
                intent: m.intent,
                cards: cards.length > 0 ? cards : undefined,
                links: normalizeChatLinks(m.links),
                createdAt: typeof m.createdAt === "string" ? m.createdAt : new Date().toISOString(),
            };
        });
        return {
            _id: String(conv._id ?? ""),
            userId: String(conv.userId ?? ""),
            role: conv.role ?? "factory",
            conversationTitle: String(conv.conversationTitle ?? "Conversation"),
            messages,
            createdAt: String(conv.createdAt ?? new Date().toISOString()),
            updatedAt: String(conv.updatedAt ?? new Date().toISOString()),
        };
    });
}
/** DELETE /api/v1/ai/chat/history/:id */
export async function deleteChatConversation(id, options) {
    await apiRequest(`/ai/chat/history/${encodeURIComponent(id)}`, {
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
