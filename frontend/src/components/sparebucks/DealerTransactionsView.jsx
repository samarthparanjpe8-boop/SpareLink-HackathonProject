"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowLeftRight, Landmark, RefreshCw, ShoppingBag } from "lucide-react";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Modal } from "@/components/common/Modal";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { useToast } from "@/components/common/Toast";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { SUPPLIER_ROUTES } from "@/constants/routes";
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
} from "./SpareBucksBadges";
import { SpareBucksSubNav } from "./SpareBucksSubNav";

export function DealerTransactionsView() {
    const { isDemo } = useAuth();
    const { toast } = useToast();

    const [rows, setRows] = React.useState([]);
    const [settlements, setSettlements] = React.useState([]);
    const [bankAccounts, setBankAccounts] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);

    const [activeChoiceRow, setActiveChoiceRow] = React.useState(null);
    const [selectedOption, setSelectedOption] = React.useState("");
    const [selectedBankId, setSelectedBankId] = React.useState("");
    const [submitting, setSubmitting] = React.useState(false);

    const loadAll = React.useCallback(async () => {
        if (isDemo) {
            setLoading(false);
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const [txRes, stlRes, bankList] = await Promise.all([
                sparebucksService.listDealerTransactions({ limit: 50 }),
                sparebucksService.listDealerSettlements({ limit: 50 }),
                sparebucksService.listBankAccounts(),
            ]);
            setRows(txRes?.data ?? []);
            setSettlements(stlRes?.data ?? []);
            setBankAccounts(Array.isArray(bankList) ? bankList : []);
        } catch (err) {
            setError(getErrorMessage(err, "Unable to load dealer transactions."));
        } finally {
            setLoading(false);
        }
    }, [isDemo]);

    React.useEffect(() => {
        void loadAll();
    }, [loadAll]);

    const verifiedBanks = React.useMemo(
        () => bankAccounts.filter((b) => b.verificationStatus === "verified"),
        [bankAccounts]
    );

    const openPreferenceModal = (row) => {
        setActiveChoiceRow(row);
        // Never pre-select a settlement preference automatically
        setSelectedOption("");
        const defaultVerified = verifiedBanks.find((b) => b.isDefault) || verifiedBanks[0];
        setSelectedBankId(defaultVerified?._id ?? "");
    };

    const handleConfirmPreference = async () => {
        if (!activeChoiceRow || !selectedOption) return;
        if (selectedOption === "bank_settlement" && !selectedBankId) {
            toast({ tone: "warning", title: "Select a verified bank account first." });
            return;
        }
        setSubmitting(true);
        try {
            await sparebucksService.setDealerPreference(activeChoiceRow.transaction.transactionId, {
                preference: selectedOption,
                ...(selectedOption === "bank_settlement" ? { bankAccountId: selectedBankId } : {}),
            });
            toast({
                tone: "success",
                title:
                    selectedOption === "marketplace"
                        ? "Converted to spendable SpareBucks"
                        : "Bank settlement requested",
                description: `Order ${activeChoiceRow.order?.orderId} updated.`,
            });
            setActiveChoiceRow(null);
            await loadAll();
        } catch (err) {
            toast({
                tone: "error",
                title: "Couldn't apply preference",
                description: getErrorMessage(err, "Order may not yet satisfy holding/approval gates."),
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div>
            <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="font-display text-3xl font-bold leading-none text-ink">
                        Dealer Transactions &amp; Settlements
                    </h1>
                    <p className="mt-1.5 text-xs text-ink-muted">
                        Choose Marketplace SpareBucks or Bank Settlement for each eligible order · 1 SB = ₹1
                    </p>
                </div>
                <Button
                    variant="secondary"
                    size="sm"
                    disabled={isDemo}
                    leftIcon={<RefreshCw size={14} aria-hidden="true" />}
                    onClick={() => void loadAll()}
                >
                    Refresh
                </Button>
            </header>

            <SpareBucksSubNav role="supplier" />

            {isDemo ? (
                <EmptyState
                    icon={ArrowLeftRight}
                    title="Live supplier account required"
                    description="Sign in with a live supplier account to view received orders and request settlements."
                />
            ) : loading ? (
                <Skeleton className="h-72 w-full rounded-md" />
            ) : error ? (
                <EmptyState
                    tone="error"
                    title="Couldn't load dealer dashboard"
                    description={error}
                    action={<Button variant="secondary" size="sm" onClick={() => void loadAll()}>Retry</Button>}
                />
            ) : (
                <div className="space-y-6">
                    {/* Received transactions */}
                    <section className="overflow-hidden rounded-md border border-line bg-paper-raised shadow-card">
                        <header className="border-b border-line px-4 py-3">
                            <h2 className="font-display text-xl font-bold text-ink">Received Transactions</h2>
                            <p className="spec-label">48-hour UTC holding countdown &amp; purchase approval gate</p>
                        </header>

                        {rows.length === 0 ? (
                            <div className="p-8 text-center text-sm text-ink-muted">
                                No SpareBucks orders received yet.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[60rem] text-left text-sm">
                                    <thead className="border-b border-line bg-paper-sunk text-2xs uppercase tracking-wider text-ink-muted">
                                        <tr>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Order / Txn</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Buyer</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Amount</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Approval</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">48h Hold Timer</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Eligibility</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Preference</th>
                                            <th className="px-4 py-2.5 text-right font-mono font-semibold">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-line-soft">
                                        {rows.map((row) => {
                                            const { transaction, order } = row;
                                            const eligible = Boolean(
                                                order?.eligibilityCheck?.eligible &&
                                                    order?.dealerSettlementPreference === "unselected"
                                            );
                                            return (
                                                <tr key={transaction.transactionId} className="hover:bg-paper">
                                                    <td className="px-4 py-3">
                                                        <Link
                                                            href={SUPPLIER_ROUTES.sparebucksTransactionDetail(transaction.transactionId)}
                                                            className="block font-mono text-xs font-semibold text-petrol-700 hover:underline"
                                                        >
                                                            {order?.orderId || transaction.orderId}
                                                        </Link>
                                                        <span className="font-mono text-2xs text-ink-faint">
                                                            {transaction.transactionId}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 font-mono text-2xs text-ink-secondary">
                                                        {order?.buyerId ? `${String(order.buyerId).slice(0, 10)}…` : "—"}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span className="block font-mono text-xs font-semibold text-ink">
                                                            {formatPaiseINR(transaction.amountInPaise)}
                                                        </span>
                                                        <span className="font-mono text-2xs text-ink-faint">
                                                            {formatSB(transaction.spareBucks)}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <ApprovalStatusBadge
                                                            status={order?.purchaseApprovalStatus}
                                                            escalated={order?.approvalEscalated}
                                                        />
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <HoldingCountdown
                                                            holdingEndTime={order?.holdingEndTime}
                                                            eligibilityCheck={order?.eligibilityCheck}
                                                        />
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <EligibilityBadge state={order?.eligibilityCheck?.state} />
                                                    </td>
                                                    <td className="px-4 py-3 font-mono text-2xs uppercase text-ink-secondary">
                                                        {order?.dealerSettlementPreference || "unselected"}
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        {eligible ? (
                                                            <Button
                                                                variant="primary"
                                                                size="sm"
                                                                onClick={() => openPreferenceModal(row)}
                                                            >
                                                                Choose Option
                                                            </Button>
                                                        ) : (
                                                            <span className="text-2xs text-ink-faint">
                                                                {order?.dealerSettlementPreference !== "unselected"
                                                                    ? "Selected"
                                                                    : "Locked"}
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>

                    {/* Settlement requests log */}
                    <section className="overflow-hidden rounded-md border border-line bg-paper-raised shadow-card">
                        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
                            <div>
                                <h2 className="font-display text-xl font-bold text-ink">Bank Settlement Requests</h2>
                                <p className="spec-label">Payouts processed through licensed provider (or marked test_submitted in sandbox)</p>
                            </div>
                            <Button asChild variant="secondary" size="sm" leftIcon={<Landmark size={13} />}>
                                <Link href={SUPPLIER_ROUTES.sparebucksBankAccounts}>Manage Bank Accounts</Link>
                            </Button>
                        </header>
                        {settlements.length === 0 ? (
                            <div className="p-8 text-center text-sm text-ink-muted">
                                No bank settlement requests submitted yet.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[46rem] text-left text-sm">
                                    <thead className="border-b border-line bg-paper-sunk text-2xs uppercase tracking-wider text-ink-muted">
                                        <tr>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Settlement ID</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Order</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Amount</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Bank Account</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Status</th>
                                            <th className="px-4 py-2.5 font-mono font-semibold">Created (UTC)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-line-soft">
                                        {settlements.map((stl) => (
                                            <tr key={stl.settlementId}>
                                                <td className="px-4 py-3">
                                                    <span className="font-mono text-xs font-semibold text-ink">{stl.settlementId}</span>
                                                    <div className="mt-1">
                                                        <SandboxModeBadge isSandbox={Boolean(stl.isSandbox)} />
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 font-mono text-xs text-ink-secondary">{stl.orderId}</td>
                                                <td className="px-4 py-3">
                                                    <span className="block font-mono text-xs font-semibold text-ink">
                                                        {formatPaiseINR(stl.amountInPaise)}
                                                    </span>
                                                    <span className="font-mono text-2xs text-ink-faint">
                                                        {formatSB(stl.spareBucks)}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 font-mono text-2xs text-ink-muted">
                                                    {stl.bankAccountId
                                                        ? `${stl.bankAccountId.bankName} · ${stl.bankAccountId.maskedAccountNumber}`
                                                        : "—"}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <SettlementStatusBadge status={stl.status} />
                                                </td>
                                                <td className="px-4 py-3 font-mono text-2xs text-ink-muted">
                                                    {formatUtcTimestamp(stl.createdAt)}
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

            {/* Explicit Dealer Preference Choice Modal */}
            <Modal
                open={Boolean(activeChoiceRow)}
                onOpenChange={(o) => {
                    if (!o) setActiveChoiceRow(null);
                }}
                title={activeChoiceRow?.order?.orderId || "Choose Destination"}
                description={
                    activeChoiceRow
                        ? `Eligible amount: ${formatPaiseINR(activeChoiceRow.transaction.amountInPaise)} (${formatSB(activeChoiceRow.transaction.spareBucks)}). Select explicitly — funds are never auto-withdrawn.`
                        : undefined
                }
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setActiveChoiceRow(null)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            loading={submitting}
                            disabled={
                                !selectedOption ||
                                (selectedOption === "bank_settlement" && !selectedBankId)
                            }
                            onClick={handleConfirmPreference}
                        >
                            Confirm Selection
                        </Button>
                    </>
                }
            >
                <div className="space-y-3">
                    <button
                        type="button"
                        onClick={() => setSelectedOption("marketplace")}
                        className={`flex w-full items-start gap-3 rounded-md border p-4 text-left transition-colors ${
                            selectedOption === "marketplace"
                                ? "border-petrol-600 bg-petrol-50 text-petrol-800"
                                : "border-line bg-paper-raised hover:border-line-strong"
                        }`}
                    >
                        <ShoppingBag size={18} className="mt-0.5 shrink-0" />
                        <div>
                            <p className="text-sm font-semibold">Option A: Marketplace SpareBucks</p>
                            <p className="mt-0.5 text-xs text-ink-muted">
                                Convert eligible funds into spendable SpareBucks (whole INR = whole SB) to purchase products directly.
                            </p>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => setSelectedOption("bank_settlement")}
                        className={`flex w-full items-start gap-3 rounded-md border p-4 text-left transition-colors ${
                            selectedOption === "bank_settlement"
                                ? "border-petrol-600 bg-petrol-50 text-petrol-800"
                                : "border-line bg-paper-raised hover:border-line-strong"
                        }`}
                    >
                        <Landmark size={18} className="mt-0.5 shrink-0" />
                        <div>
                            <p className="text-sm font-semibold">Option B: Bank Settlement</p>
                            <p className="mt-0.5 text-xs text-ink-muted">
                                Request the equivalent INR payout to a verified bank account via the licensed payment provider.
                            </p>
                        </div>
                    </button>

                    {selectedOption === "bank_settlement" ? (
                        <div className="rounded-md border border-line bg-paper p-3.5">
                            <label htmlFor="dealer-bank-select" className="spec-label block mb-2">
                                Verified Bank Account
                            </label>
                            {verifiedBanks.length === 0 ? (
                                <p className="text-xs text-danger">
                                    No verified bank accounts available.{" "}
                                    <Link
                                        href={SUPPLIER_ROUTES.sparebucksBankAccounts}
                                        className="font-semibold underline"
                                    >
                                        Add &amp; verify a bank account first
                                    </Link>
                                    .
                                </p>
                            ) : (
                                <select
                                    id="dealer-bank-select"
                                    value={selectedBankId}
                                    onChange={(e) => setSelectedBankId(e.target.value)}
                                    className={fieldControlClass()}
                                >
                                    {verifiedBanks.map((bank) => (
                                        <option key={bank._id} value={bank._id}>
                                            {bank.bankName} · {bank.maskedAccountNumber} ({bank.accountHolderName})
                                        </option>
                                    ))}
                                </select>
                            )}
                        </div>
                    ) : null}
                </div>
            </Modal>
        </div>
    );
}
