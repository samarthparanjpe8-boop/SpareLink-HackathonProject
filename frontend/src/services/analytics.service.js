/**
 * Factual analytics (section 20). 100% deterministic database aggregations;
 * predictions and estimates live in ai.service.ts.
 */
import { apiRequest, maybeUnwrap } from "@/lib/api";
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function formatMonthLabel(period) {
    const match = /^(\d{4})-(\d{2})$/.exec(period);
    if (!match)
        return period;
    const monthIdx = Number(match[2]) - 1;
    const shortYear = match[1].slice(-2);
    return `${MONTH_NAMES[monthIdx] ?? match[2]} '${shortYear}`;
}
function normalizeFactoryAnalytics(raw) {
    if (typeof raw.totalSpend === "number" && raw.requestStatusCounts) {
        return raw;
    }
    const byStatus = raw.requests?.byStatus ?? raw.requestStatusCounts ?? {};
    const totalRequests = raw.requests?.total ?? raw.totalRequests ?? 0;
    const requestStatusCounts = {
        all: totalRequests,
        pending: byStatus.pending ?? 0,
        quoted: byStatus.quoted ?? 0,
        accepted: byStatus.accepted ?? 0,
        processing: byStatus.processing ?? 0,
        completed: byStatus.completed ?? 0,
        rejected: byStatus.rejected ?? 0,
        cancelled: byStatus.cancelled ?? 0,
    };
    const confirmedTransactions = raw.summary?.totalTransactions ?? raw.confirmedTransactions ?? 0;
    const totalSpend = raw.summary?.totalExpenditure ?? raw.totalSpend ?? 0;
    const averageOrderValue = raw.summary?.avgOrderValue ?? raw.averageOrderValue ?? 0;
    const monthlySpendTrend = raw.monthlySpendTrend ??
        (raw.monthlyTrends ?? []).map((m) => ({
            month: m.period,
            label: formatMonthLabel(m.period),
            value: m.totalAmount ?? 0,
            volume: m.transactionCount ?? 0,
        }));
    const spendByIndustry = (raw.spendByIndustry ?? []).map((item) => ({
        label: item.label ?? item.industryName ?? "Unknown Industry",
        value: item.value ?? item.totalAmount ?? 0,
        ...(item.transactionCount !== undefined ? { series: { count: item.transactionCount } } : {}),
    }));
    const spendByCategory = (raw.spendByCategory ?? []).map((item) => ({
        label: item.label ?? item.category ?? "Uncategorised",
        value: item.value ?? item.totalAmount ?? 0,
        ...(item.transactionCount !== undefined ? { series: { count: item.transactionCount } } : {}),
    }));
    const supplierDistribution = (raw.supplierDistribution ?? []).map((item) => ({
        label: item.label ?? item.businessName ?? "Unknown Supplier",
        value: item.value ?? item.totalAmount ?? 0,
        ...(item.transactionCount !== undefined ? { series: { count: item.transactionCount } } : {}),
    }));
    const topParts = raw.topParts ??
        (raw.topPurchasedParts ?? []).map((p) => ({
            sparePartId: p.sparePartId,
            name: p.partName ?? "Unknown Part",
            partNumber: p.partNumber ?? "",
            componentCategory: p.componentCategory ?? "",
            quantity: p.totalQuantity ?? 0,
            orders: p.purchaseCount ?? 0,
            spend: p.totalSpend ?? 0,
        }));
    return {
        totalRequests,
        requestStatusCounts,
        confirmedTransactions,
        totalSpend,
        averageOrderValue,
        topParts,
        spendByIndustry,
        spendByCategory,
        monthlySpendTrend,
        supplierDistribution,
    };
}
function normalizeSupplierAnalytics(raw) {
    if (typeof raw.totalListings === "number" && Array.isArray(raw.monthlyRevenueTrend)) {
        return raw;
    }
    const byStatus = raw.requests?.byStatus ?? {};
    const totalTransactions = raw.summary?.totalTransactions ?? raw.confirmedTransactions ?? 0;
    const totalRevenue = raw.summary?.totalRevenue ?? raw.totalRevenue ?? 0;
    const totalListings = raw.inventory?.totalListings ?? raw.totalListings ?? 0;
    const activeProducts = raw.inventory?.activeListings ?? raw.activeProducts ?? 0;
    const lowStockProducts = raw.inventory?.lowStockListings ?? raw.lowStockProducts ?? 0;
    return {
        totalListings,
        activeProducts,
        lowStockProducts,
        pendingRequests: (byStatus.pending ?? 0) + (byStatus.quoted ?? 0),
        acceptedRequests: byStatus.accepted ?? 0,
        processingRequests: byStatus.processing ?? 0,
        completedTransactions: byStatus.completed ?? totalTransactions,
        confirmedTransactions: totalTransactions,
        totalRevenue,
        averageOrderValue: totalTransactions > 0 ? Math.round(totalRevenue / totalTransactions) : 0,
        mostRequestedParts: (raw.mostRequestedParts ?? []).map((p) => ({
            sparePartId: p.sparePartId,
            name: p.name ?? p.partName ?? "Unknown Part",
            partNumber: p.partNumber ?? "",
            componentCategory: p.componentCategory ?? "",
            quantity: p.quantity ?? p.totalRequestedQuantity ?? 0,
            orders: p.orders ?? p.requestCount ?? 0,
            spend: p.spend ?? 0,
        })),
        demandByIndustry: (raw.demandByIndustry ?? []).map((item) => ({
            label: item.label ?? item.industryName ?? "Unknown Industry",
            value: item.value ?? item.revenue ?? 0,
        })),
        revenueByCategory: raw.revenueByCategory ?? [],
        monthlyRevenueTrend: raw.monthlyRevenueTrend ??
            (raw.monthlyTrends ?? []).map((m) => ({
                month: m.period,
                label: formatMonthLabel(m.period),
                value: m.revenue ?? 0,
                volume: m.transactionCount ?? 0,
            })),
        stockMovementSummary: raw.stockMovementSummary ?? {
            inStock: Math.max(0, activeProducts - lowStockProducts),
            lowStock: lowStockProducts,
            outOfStock: 0,
            madeToOrder: 0,
            stockValue: 0,
        },
        customers: raw.customers ?? [],
    };
}
/** GET /api/v1/analytics/factory */
export async function getFactoryAnalytics(options) {
    const response = await apiRequest("/analytics/factory", { signal: options?.signal });
    return normalizeFactoryAnalytics(maybeUnwrap(response));
}
/** GET /api/v1/analytics/supplier */
export async function getSupplierAnalytics(options) {
    const response = await apiRequest("/analytics/supplier", { signal: options?.signal });
    return normalizeSupplierAnalytics(maybeUnwrap(response));
}
export const analyticsService = { getFactoryAnalytics, getSupplierAnalytics };
