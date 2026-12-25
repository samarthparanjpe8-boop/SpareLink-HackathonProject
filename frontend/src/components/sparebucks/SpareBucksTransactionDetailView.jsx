"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { FACTORY_ROUTES, SUPPLIER_ROUTES } from "@/constants/routes";
import { getErrorMessage } from "@/lib/errors";
import { formatPaiseINR, formatSB, formatUtcTimestamp } from "@/lib/sparebucksMoney";
import { useAuth } from "@/providers/AuthProvider";
import { sparebucksService } from "@/services";
import { HoldingCountdown } from "./HoldingCountdown";
import {
    ApprovalStatusBadge,
    EligibilityBadge,
    SandboxModeBadge,
    SettlementStatusBadge,
    WalletTxnStatusBadge,
    WalletTxnTypeBadge,
} from "./SpareBucksBadges";
import { SpareBucksSubNav } from "./SpareBucksSubNav";
import { downloadTransactionReceipt } from "./SpareBucksTransactionsView";

function DetailRow({ label, value }) {
    return (
        <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-4">
            <dt className="spec-label">{label}</dt>
            <dd className="text-sm text-ink sm:col-span-2">{value}</dd>
        </div>
    );
}

export function SpareBucksTransactionDetailView({ role }) {
    const params = useParams();
    const transactionId = Array.isArray(params.id) ? params.id[0] : params.id;
    const { isDemo } = useAuth();
    const routes = role === "supplier" ? SUPPLIER_ROUTES : FACTORY_ROUTES;

    const [txn, setTxn] = React.useState(null);
    const [order, setOrder] = React.useState(null);
    const [settlement, setSettlement] = React.useState(null);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);

    React.useEffect(() => {
        if (!transactionId || isDemo) {
            setLoading(false);
            return;
        }
        let cancelled = false;
        const load = async () => {
            setLoading(true);
            setError(null);
            try {
                if (role === "supplier") {
                    try {
                        const detail = await sparebucksService.getDealerTransaction(transactionId);
                        if (!cancelled) {
                            setTxn(detail.transaction);
                            setOrder(detail.order);
                        }
                    } catch {
                        // Fall back to own wallet transaction lookup (e.g. top-up or outgoing purchase)
                        const list = await sparebucksService.listWalletTransactions({ limit: 100 });
                        const found = (list?.data ?? []).find((t) => t.transactionId === transactionId);
                        if (!found) throw new Error("Transaction not found.");
                        const ord = found.orderId
                            ? await sparebucksService.getMarketplaceOrder(found.orderId).catch(() => null)
                            : null;
                        if (!cancelled) {
                            setTxn(found);
                            setOrder(ord);
                        }
                    }
                } else {
                    const list = await sparebucksService.listWalletTransactions({ limit: 100 });
                    const found = (list?.data ?? []).find((t) => t.transactionId === transactionId);
                    if (!found) throw new Error("Transaction not found.");
                    const ord = found.orderId
                        ? await sparebucksService.getMarketplaceOrder(found.orderId).catch(() => null)
                        : null;
                    if (!cancelled) {
                        setTxn(found);
                        setOrder(ord);
                    }
                }
            } catch (err) {
                if (!cancelled) setError(getErrorMessage(err, "Unable to load transaction details."));
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        void load();
        return () => {
            cancelled = true;
        };
    }, [transactionId, role, isDemo]);

    React.useEffect(() => {
        if (role !== "supplier" || !order?.orderId || isDemo) return;
        sparebucksService
            .listDealerSettlements({ limit: 50 })
            .then((res) => {
                const match = (res?.data ?? []).find((s) => s.orderId === order.orderId);
                if (match) setSettlement(match);
            })
            .catch(() => {});
    }, [role, order?.orderId, isDemo]);

    return (
        <div>
            <div className="mb-4">
                <Link
                    href={routes.sparebucksTransactions}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-petrol-700 hover:text-petrol-900"
                >
                    <ArrowLeft size={14} aria-hidden="true" />
                    Back to Transactions
                </Link>
            </div>

            <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="font-display text-3xl font-bold leading-none text-ink">
                        {transactionId}
                    </h1>
                </div>
                {txn ? (
                    <div className="flex flex-wrap items-center gap-2">
                        <SandboxModeBadge isSandbox={Boolean(txn.isSandbox)} />
                        <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<Download size={14} aria-hidden="true" />}
                            onClick={() => downloadTransactionReceipt(txn, order)}
                        >
                            Download Receipt
                        </Button>
                    </div>
                ) : null}
            </header>

            <SpareBucksSubNav role={role} />

            {loading ? (
                <Skeleton className="h-80 w-full rounded-md" />
            ) : error || !txn ? (
                <EmptyState
                    tone="error"
                    title="Transaction not found"
                    description={error || "This transaction does not exist or belongs to another account."}
                />
            ) : (
                <div className="grid gap-6 lg:grid-cols-12">
                    <section className="rounded-md border border-line bg-paper-raised p-5 shadow-card lg:col-span-8">
                        <h2 className="spec-label text-petrol-700">Complete Transaction Details</h2>
                        <dl className="mt-3 divide-y divide-line-soft">
                            <DetailRow label="Transaction ID" value={<span className="font-mono font-semibold">{txn.transactionId}</span>} />
                            <DetailRow label="Order ID" value={<span className="font-mono">{txn.orderId || order?.orderId || "—"}</span>} />
                            <DetailRow label="Buyer" value={<span className="font-mono text-xs">{order?.buyerId || (txn.direction === "debit" ? txn.userId : txn.counterpartyUserId) || "—"}</span>} />
                            <DetailRow label="Dealer" value={<span className="font-mono text-xs">{order?.dealerId || (txn.transactionType === "dealer_receipt" ? txn.userId : txn.counterpartyUserId) || "—"}</span>} />
                            <DetailRow label="Type" value={<WalletTxnTypeBadge type={txn.transactionType} />} />
                            <DetailRow
                                label="Amount"
                                value={
                                    <span className="inline-flex items-baseline gap-2">
                                        <span className="font-mono text-base font-bold text-ink">
                                            {formatPaiseINR(txn.amountInPaise)}
                                        </span>
                                        <span className="font-mono text-xs text-ink-muted">
                                            {formatSB(txn.spareBucks)}
                                        </span>
                                    </span>
                                }
                            />
                            {order?.securityDepositInPaise > 0 ? (
                                <DetailRow
                                    label="Security Deposit"
                                    value={
                                        <span className="font-mono text-xs font-semibold text-petrol-700">
                                            {formatPaiseINR(order.securityDepositInPaise)}
                                            {order.minimumSecurityDepositInPaise > 0
                                                ? ` (min required: ${formatPaiseINR(order.minimumSecurityDepositInPaise)})`
                                                : ""}
                                        </span>
                                    }
                                />
                            ) : null}
                            <DetailRow
                                label="Payment Status"
                                value={
                                    <div className="flex flex-wrap items-center gap-2">
                                        <WalletTxnStatusBadge status={txn.status} />
                                        {order?.paymentStatus ? (
                                            <span className="font-mono text-xs uppercase text-ink-muted">
                                                Order: {order.paymentStatus}
                                            </span>
                                        ) : null}
                                    </div>
                                }
                            />
                            <DetailRow
                                label="Purchase Approval"
                                value={
                                    order ? (
                                        <ApprovalStatusBadge
                                            status={order.purchaseApprovalStatus}
                                            escalated={order.approvalEscalated}
                                        />
                                    ) : "—"
                                }
                            />
                            <DetailRow
                                label="Holding Start (UTC)"
                                value={<span className="font-mono text-xs">{formatUtcTimestamp(order?.holdingStartTime)}</span>}
                            />
                            <DetailRow
                                label="Holding End (UTC)"
                                value={<span className="font-mono text-xs">{formatUtcTimestamp(order?.holdingEndTime)}</span>}
                            />
                            <DetailRow
                                label="Dealer Preference"
                                value={<span className="font-mono text-xs uppercase">{order?.dealerSettlementPreference || "—"}</span>}
                            />
                            <DetailRow
                                label="Settlement Status"
                                value={
                                    settlement ? (
                                        <SettlementStatusBadge status={settlement.status} />
                                    ) : order?.eligibilityCheck ? (
                                        <EligibilityBadge state={order.eligibilityCheck.state} />
                                    ) : "—"
                                }
                            />
                            <DetailRow
                                label="Refund Information"
                                value={
                                    order?.gatewayRefundId || order?.rejectionReason ? (
                                        <div className="space-y-1 text-xs">
                                            {order.rejectionReason ? <p>Reason: {order.rejectionReason}</p> : null}
                                            {order.gatewayRefundId ? (
                                                <p className="font-mono text-ink-muted">Refund Ref: {order.gatewayRefundId}</p>
                                            ) : null}
                                        </div>
                                    ) : "No refund recorded"
                                }
                            />
                            <DetailRow label="Gateway Reference" value={<span className="font-mono text-xs">{txn.gatewayReference || "—"}</span>} />
                            <DetailRow label="Recorded At (UTC)" value={<span className="font-mono text-xs">{formatUtcTimestamp(txn.createdAt)}</span>} />
                        </dl>
                    </section>

                    <aside className="space-y-4 lg:col-span-4">
                        {order ? (
                            <div className="rounded-md border border-line-strong bg-paper-elevated p-5 shadow-card">
                                <h2 className="spec-label text-petrol-700">Server-Verified Hold &amp; Eligibility</h2>
                                <div className="mt-3">
                                    <HoldingCountdown
                                        holdingEndTime={order.holdingEndTime}
                                        eligibilityCheck={order.eligibilityCheck}
                                    />
                                </div>
                                {order.eligibilityCheck?.reasons?.length > 0 ? (
                                    <ul className="mt-3 space-y-1.5 text-xs text-ink-muted">
                                        {order.eligibilityCheck.reasons.map((r) => (
                                            <li key={r}>• {r}</li>
                                        ))}
                                    </ul>
                                ) : null}
                                {role === "supplier" && order.eligibilityCheck?.eligible ? (
                                    <div className="mt-4">
                                        <Button asChild variant="primary" size="sm" fullWidth>
                                            <Link href={SUPPLIER_ROUTES.sparebucksDealer}>
                                                Choose Marketplace or Bank Settlement
                                            </Link>
                                        </Button>
                                    </div>
                                ) : null}
                            </div>
                        ) : null}
                    </aside>
                </div>
            )}
        </div>
    );
}
