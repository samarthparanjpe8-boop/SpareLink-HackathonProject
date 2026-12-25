"use client";
import * as React from "react";
import Link from "next/link";
import { Download, Search, Wallet } from "lucide-react";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { FACTORY_ROUTES, SUPPLIER_ROUTES } from "@/constants/routes";
import { getErrorMessage } from "@/lib/errors";
import { formatDualAmount, formatPaiseINR, formatSB, formatUtcTimestamp } from "@/lib/sparebucksMoney";
import { useAuth } from "@/providers/AuthProvider";
import { sparebucksService } from "@/services";
import { WalletTxnStatusBadge, WalletTxnTypeBadge } from "./SpareBucksBadges";
import { SpareBucksSubNav } from "./SpareBucksSubNav";

const FILTER_TABS = [
    { key: "all", label: "All" },
    { key: "added_funds", label: "Added Funds" },
    { key: "payments", label: "Payments" },
    { key: "received_payments", label: "Received Payments" },
    { key: "marketplace_purchases", label: "Marketplace Purchases" },
    { key: "pending_settlements", label: "Pending Settlements" },
    { key: "completed_settlements", label: "Completed Settlements" },
    { key: "refunds", label: "Refunds" },
];

export function downloadTransactionReceipt(txn, order = null) {
    const lines = [
        "SPARELINK — SPAREBUCKS TRANSACTION RECEIPT",
        "==========================================",
        `Transaction ID     : ${txn.transactionId}`,
        `Order ID           : ${txn.orderId || order?.orderId || "N/A"}`,
        `Transaction Type   : ${txn.transactionType}`,
        `Direction          : ${txn.direction}`,
        `Amount (INR = SB)  : ${formatDualAmount(txn.amountInPaise, txn.spareBucks)}`,
        `Payment Status     : ${order?.paymentStatus || txn.status}`,
        `Approval Status    : ${order?.purchaseApprovalStatus || "N/A"}`,
        `Holding Start (UTC): ${order?.holdingStartTime ? formatUtcTimestamp(order.holdingStartTime) : "N/A"}`,
        `Holding End (UTC)  : ${order?.holdingEndTime ? formatUtcTimestamp(order.holdingEndTime) : "N/A"}`,
        `Settlement Pref    : ${order?.dealerSettlementPreference || "N/A"}`,
        `Gateway Reference  : ${txn.gatewayReference || "N/A"}`,
        `Provider Mode      : ${txn.isSandbox ? "SANDBOX (TEST MODE — NO REAL MONEY)" : txn.provider}`,
        `Recorded At (UTC)  : ${formatUtcTimestamp(txn.createdAt)}`,
        `Description        : ${txn.description || "—"}`,
        "==========================================",
        "1 SpareBuck (SB) = 1 INR (100 paise).",
    ];
    const blob = new Blob([`${lines.join("\r\n")}\r\n`], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `sparebucks-receipt-${txn.transactionId}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

function queryForFilter(filterKey) {
    switch (filterKey) {
        case "added_funds":
            return { type: "top_up" };
        case "payments":
        case "marketplace_purchases":
            return { type: "marketplace_payment" };
        case "received_payments":
            return { type: "dealer_receipt" };
        case "pending_settlements":
            return { type: "bank_settlement", status: "pending" };
        case "completed_settlements":
            return { type: "bank_settlement", status: "completed" };
        case "refunds":
            return { type: "refund" };
        default:
            return {};
    }
}

export function SpareBucksTransactionsView({ role }) {
    const { isDemo } = useAuth();
    const routes = role === "supplier" ? SUPPLIER_ROUTES : FACTORY_ROUTES;

    const [activeFilter, setActiveFilter] = React.useState("all");
    const [searchText, setSearchText] = React.useState("");
    const [fromDate, setFromDate] = React.useState("");
    const [toDate, setToDate] = React.useState("");
    const [page, setPage] = React.useState(1);

    const [items, setItems] = React.useState([]);
    const [pagination, setPagination] = React.useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);

    const loadTransactions = React.useCallback(async () => {
        if (isDemo) {
            setLoading(false);
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const res = await sparebucksService.listWalletTransactions({
                ...queryForFilter(activeFilter),
                page,
                limit: 20,
            });
            setItems(res?.data ?? []);
            setPagination(res?.pagination ?? { page: 1, limit: 20, total: 0, totalPages: 1 });
        } catch (err) {
            setError(getErrorMessage(err, "Unable to load SpareBucks transactions."));
        } finally {
            setLoading(false);
        }
    }, [isDemo, activeFilter, page]);

    React.useEffect(() => {
        void loadTransactions();
    }, [loadTransactions]);

    const visibleItems = React.useMemo(() => {
        const needle = searchText.trim().toLowerCase();
        const fromMs = fromDate ? new Date(`${fromDate}T00:00:00.000Z`).getTime() : null;
        const toMs = toDate ? new Date(`${toDate}T23:59:59.999Z`).getTime() : null;

        return items.filter((txn) => {
            if (needle) {
                const hay = `${txn.transactionId} ${txn.orderId || ""} ${txn.description || ""} ${txn.gatewayReference || ""}`.toLowerCase();
                if (!hay.includes(needle)) return false;
            }
            const createdMs = new Date(txn.createdAt).getTime();
            if (fromMs !== null && createdMs < fromMs) return false;
            if (toMs !== null && createdMs > toMs) return false;
            return true;
        });
    }, [items, searchText, fromDate, toDate]);

    return (
        <div>
            <header className="mb-5">
                <h1 className="font-display text-3xl font-bold leading-none text-ink">
                    Transaction History
                </h1>
                <p className="mt-1.5 text-xs text-ink-muted">
                    Filter by type, search by ID or order, filter by date, and download receipts.
                </p>
            </header>

            <SpareBucksSubNav role={role} />

            {isDemo ? (
                <EmptyState
                    icon={Wallet}
                    title="Live account required"
                    description="Sign in with a live backend account to view real SpareBucks transaction history."
                />
            ) : (
                <div className="space-y-4">
                    {/* Filter chips */}
                    <div className="flex flex-wrap gap-1.5">
                        {FILTER_TABS.map((tab) => {
                            const active = activeFilter === tab.key;
                            return (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => {
                                        setActiveFilter(tab.key);
                                        setPage(1);
                                    }}
                                    className={`rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${
                                        active
                                            ? "border-petrol-600 bg-petrol-600 text-paper-raised"
                                            : "border-line bg-paper-raised text-ink-secondary hover:border-line-strong hover:text-ink"
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Search & date filters */}
                    <div className="grid gap-3 rounded-md border border-line bg-paper-raised p-4 sm:grid-cols-3">
                        <div className="relative">
                            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
                            <input
                                type="text"
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                                placeholder="Search txn ID, order ID, description..."
                                className={fieldControlClass({ className: "pl-9" })}
                            />
                        </div>
                        <input
                            type="date"
                            aria-label="From date"
                            value={fromDate}
                            onChange={(e) => setFromDate(e.target.value)}
                            className={fieldControlClass()}
                        />
                        <input
                            type="date"
                            aria-label="To date"
                            value={toDate}
                            onChange={(e) => setToDate(e.target.value)}
                            className={fieldControlClass()}
                        />
                    </div>

                    {loading ? (
                        <Skeleton className="h-64 w-full rounded-md" />
                    ) : error ? (
                        <EmptyState
                            tone="error"
                            title="Couldn't load transactions"
                            description={error}
                            action={<Button variant="secondary" size="sm" onClick={() => void loadTransactions()}>Retry</Button>}
                        />
                    ) : visibleItems.length === 0 ? (
                        <EmptyState
                            title="No matching transactions"
                            description="Try clearing your search term, date range, or switching transaction filters."
                        />
                    ) : (
                        <div className="overflow-hidden rounded-md border border-line bg-paper-raised shadow-card">
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[52rem] text-left text-sm">
                                    <thead className="border-b border-line bg-paper-sunk text-2xs uppercase tracking-wider text-ink-muted">
                                        <tr>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Transaction ID</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Order ID</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Type</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Amount</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Status</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Date (UTC)</th>
                                            <th className="px-4 py-2.5 text-right font-mono font-semibold">Receipt</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-line-soft">
                                        {visibleItems.map((txn) => (
                                            <tr key={txn.transactionId} className="transition-colors hover:bg-paper">
                                                <td className="px-4 py-3 font-mono text-xs font-semibold text-petrol-700">
                                                    <Link
                                                        href={routes.sparebucksTransactionDetail(txn.transactionId)}
                                                        className="underline-offset-2 hover:underline"
                                                    >
                                                        {txn.transactionId}
                                                    </Link>
                                                </td>
                                                <td className="px-4 py-3 font-mono text-xs text-ink-secondary">
                                                    {txn.orderId || "—"}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <WalletTxnTypeBadge type={txn.transactionType} />
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className={`block font-mono text-xs font-semibold ${txn.direction === "credit" ? "text-verified" : "text-ink"}`}>
                                                        {txn.direction === "credit" ? "+" : "-"}
                                                        {formatPaiseINR(txn.amountInPaise)}
                                                    </span>
                                                    <span className="font-mono text-2xs text-ink-faint">
                                                        {formatSB(txn.spareBucks)}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <WalletTxnStatusBadge status={txn.status} />
                                                </td>
                                                <td className="px-4 py-3 font-mono text-2xs text-ink-muted">
                                                    {formatUtcTimestamp(txn.createdAt)}
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        leftIcon={<Download size={13} aria-hidden="true" />}
                                                        onClick={() => downloadTransactionReceipt(txn)}
                                                    >
                                                        Receipt
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {pagination.totalPages > 1 ? (
                        <Pagination
                            page={pagination.page}
                            totalPages={pagination.totalPages}
                            total={pagination.total}
                            limit={pagination.limit}
                            onPageChange={setPage}
                        />
                    ) : null}
                </div>
            )}
        </div>
    );
}
