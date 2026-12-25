"use client";
import * as React from "react";
import Link from "next/link";
import {
    ArrowLeftRight,
    ArrowRight,
    Landmark,
    PlusCircle,
    ReceiptText,
    RefreshCw,
    ShieldAlert,
    ShoppingBag,
    Wallet,
} from "lucide-react";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { FACTORY_ROUTES, SUPPLIER_ROUTES } from "@/constants/routes";
import { getErrorMessage } from "@/lib/errors";
import {
    formatPaiseINR,
    formatSB,
    formatUtcTimestamp,
    paiseToFloorSB,
} from "@/lib/sparebucksMoney";
import { useAuth } from "@/providers/AuthProvider";
import { sparebucksService } from "@/services";
import { SandboxModeBadge, WalletTxnStatusBadge, WalletTxnTypeBadge } from "./SpareBucksBadges";
import { SpareBucksSubNav } from "./SpareBucksSubNav";

function KpiCard({ label, paise, note, tone = "default" }) {
    const borderTone =
        tone === "primary"
            ? "border-petrol-200 bg-petrol-50/40"
            : tone === "amber"
              ? "border-amber-line bg-amber-soft/30"
              : "border-line bg-paper-raised";
    return (
        <div className={`rounded-md border p-4 shadow-card ${borderTone}`}>
            <p className="spec-label">{label}</p>
            <div className="mt-2 flex flex-wrap items-baseline gap-2">
                <span className="font-display text-3xl font-bold leading-none text-ink">
                    {formatPaiseINR(paise)}
                </span>
                <span className="font-mono text-xs text-ink-muted">
                    {formatSB(paiseToFloorSB(paise))}
                </span>
            </div>
            {note ? <p className="mt-2 text-xs text-ink-muted">{note}</p> : null}
        </div>
    );
}

export function SpareBucksDashboardView({ role }) {
    const { isDemo } = useAuth();
    const isSupplier = role === "supplier";
    const routes = isSupplier ? SUPPLIER_ROUTES : FACTORY_ROUTES;

    const [summary, setSummary] = React.useState(null);
    const [recentTxns, setRecentTxns] = React.useState([]);
    const [awaitingSettlementPaise, setAwaitingSettlementPaise] = React.useState(0);
    const [loading, setLoading] = React.useState(true);
    const [refreshing, setRefreshing] = React.useState(false);
    const [error, setError] = React.useState(null);

    const loadData = React.useCallback(async (isRefresh = false) => {
        if (isDemo) {
            setLoading(false);
            return;
        }
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        setError(null);
        try {
            const requests = [
                sparebucksService.getWalletSummary(),
                sparebucksService.listWalletTransactions({ limit: 8 }),
            ];
            if (isSupplier) {
                requests.push(sparebucksService.listDealerSettlements({ limit: 50 }));
            }
            const [sumRes, txnRes, stlRes] = await Promise.all(requests);
            setSummary(sumRes);
            setRecentTxns(txnRes?.data ?? []);
            if (isSupplier && stlRes?.data) {
                const activePaise = stlRes.data
                    .filter((s) => ["pending", "processing", "test_submitted"].includes(s.status))
                    .reduce((acc, s) => acc + (Number.isSafeInteger(s.amountInPaise) ? s.amountInPaise : 0), 0);
                setAwaitingSettlementPaise(activePaise);
            }
        } catch (err) {
            setError(getErrorMessage(err, "Unable to load SpareBucks wallet."));
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [isDemo, isSupplier]);

    React.useEffect(() => {
        void loadData(false);
    }, [loadData]);

    const wallet = summary?.wallet;
    const totalBalancePaise = wallet
        ? wallet.availableBalance + wallet.pendingBalance + wallet.reservedBalance
        : 0;

    const totalMarketplaceSpending = React.useMemo(() => {
        const rows = summary?.breakdown ?? [];
        return rows
            .filter((r) => r.transactionType === "marketplace_payment" && r.status === "completed")
            .reduce((acc, r) => acc + (Number.isSafeInteger(r.totalInPaise) ? r.totalInPaise : 0), 0);
    }, [summary]);

    return (
        <div>
            <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="font-display text-3xl font-bold leading-none text-ink">
                        SpareBucks Wallet
                    </h1>
                    <p className="mt-1.5 text-xs text-ink-muted">
                        Optional marketplace credit · 1 SB = ₹1
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {summary ? <SandboxModeBadge isSandbox={summary.gatewayMode === "sandbox"} /> : null}
                    <Button
                        variant="secondary"
                        size="sm"
                        loading={refreshing}
                        disabled={isDemo}
                        leftIcon={<RefreshCw size={14} aria-hidden="true" />}
                        onClick={() => void loadData(true)}
                    >
                        Refresh
                    </Button>
                </div>
            </header>

            <SpareBucksSubNav role={role} />

            {isDemo ? (
                <EmptyState
                    icon={Wallet}
                    title="Live API account required for SpareBucks"
                    description="Sign in with a real factory or supplier account connected to the backend API to access your SpareBucks wallet."
                />
            ) : loading ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, idx) => (
                        <Skeleton key={idx} className="h-28 rounded-md" />
                    ))}
                </div>
            ) : error ? (
                <EmptyState
                    tone="error"
                    title="Couldn't load SpareBucks wallet"
                    description={error}
                    action={
                        <Button variant="secondary" size="sm" onClick={() => void loadData(false)}>
                            Retry
                        </Button>
                    }
                />
            ) : (
                <div className="space-y-6">
                    {/* Quick Action Bar */}
                    <div className="flex flex-wrap items-center gap-2.5">
                        <Button asChild variant="primary" size="md" leftIcon={<PlusCircle size={15} aria-hidden="true" />}>
                            <Link href={routes.sparebucksAddFunds}>Add Funds</Link>
                        </Button>
                        <Button asChild variant="secondary" size="md" leftIcon={<ReceiptText size={15} aria-hidden="true" />}>
                            <Link href={routes.sparebucksTransactions}>View Transactions</Link>
                        </Button>
                        <Button asChild variant="secondary" size="md" leftIcon={<ShoppingBag size={15} aria-hidden="true" />}>
                            <Link href={isSupplier ? "/parts" : FACTORY_ROUTES.parts}>Go to Marketplace</Link>
                        </Button>
                        {isSupplier ? (
                            <>
                                <Button asChild variant="secondary" size="md" leftIcon={<ArrowLeftRight size={15} aria-hidden="true" />}>
                                    <Link href={SUPPLIER_ROUTES.sparebucksDealer}>Dealer Settlements</Link>
                                </Button>
                                <Button asChild variant="secondary" size="md" leftIcon={<Landmark size={15} aria-hidden="true" />}>
                                    <Link href={SUPPLIER_ROUTES.sparebucksBankAccounts}>Manage Bank Accounts</Link>
                                </Button>
                            </>
                        ) : null}
                    </div>

                    {/* Fintech KPI Grid */}
                    <section aria-label="Wallet balances" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        <KpiCard
                            label="Total Balance"
                            paise={totalBalancePaise}
                            note="Available + Pending + Reserved"
                            tone="primary"
                        />
                        <KpiCard
                            label="Available SpareBucks"
                            paise={wallet?.availableBalance ?? 0}
                            note="Ready to spend in the marketplace"
                        />
                        <KpiCard
                            label="Pending SpareBucks"
                            paise={wallet?.pendingBalance ?? 0}
                            note="In 48-hour hold or awaiting purchase approval"
                            tone="amber"
                        />
                        <KpiCard
                            label="Reserved Balance"
                            paise={wallet?.reservedBalance ?? 0}
                            note="Locked for active settlement, partial pay, or refund"
                        />
                        <KpiCard
                            label="Amount Awaiting Settlement"
                            paise={awaitingSettlementPaise}
                            note={isSupplier ? "Bank payout requests in progress" : "Applies to dealer payouts"}
                        />
                        <KpiCard
                            label="Total Marketplace Spending"
                            paise={totalMarketplaceSpending}
                            note="Confirmed marketplace payments"
                        />
                    </section>

                    {summary?.reconciliation?.balanced === false ? (
                        <div className="flex items-center gap-2 rounded-md border border-danger-line bg-danger-soft px-4 py-3 text-xs font-medium text-danger">
                            <ShieldAlert size={15} aria-hidden="true" />
                            <span>Ledger discrepancy detected — contact support before transacting.</span>
                        </div>
                    ) : null}

                    {/* Recent Transactions */}
                    <section className="overflow-hidden rounded-md border border-line bg-paper-raised shadow-card">
                        <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                            <h2 className="font-display text-xl font-bold text-ink">Recent Transactions</h2>
                            <Link
                                href={routes.sparebucksTransactions}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-petrol-700 hover:text-petrol-900"
                            >
                                View all
                                <ArrowRight size={13} aria-hidden="true" />
                            </Link>
                        </header>

                        {recentTxns.length === 0 ? (
                            <div className="p-8 text-center">
                                <p className="text-sm font-semibold text-ink">No SpareBucks transactions yet</p>
                                <p className="mt-1 text-xs text-ink-muted">
                                    Add funds or pay for an eligible marketplace order using SpareBucks to see activity here.
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[42rem] text-left text-sm">
                                    <thead className="border-b border-line bg-paper-sunk text-2xs uppercase tracking-wider text-ink-muted">
                                        <tr>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Transaction ID</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Type</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Amount</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Status</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Timestamp (UTC)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-line-soft">
                                        {recentTxns.map((txn) => (
                                            <tr key={txn.transactionId} className="transition-colors hover:bg-paper">
                                                <td className="px-4 py-3 font-mono text-xs font-semibold text-petrol-700">
                                                    <Link
                                                        href={routes.sparebucksTransactionDetail(txn.transactionId)}
                                                        className="underline-offset-2 hover:underline"
                                                    >
                                                        {txn.transactionId}
                                                    </Link>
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
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </div>
            )}
        </div>
    );
}
