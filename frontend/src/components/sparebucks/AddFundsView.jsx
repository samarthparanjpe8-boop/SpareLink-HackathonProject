"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Info, Lock, ShieldCheck, Wallet } from "lucide-react";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { FormField } from "@/components/common/FormField";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { useToast } from "@/components/common/Toast";
import { FACTORY_ROUTES, SUPPLIER_ROUTES } from "@/constants/routes";
import { getErrorMessage } from "@/lib/errors";
import {
    computeMinDepositWholePaise,
    computeMinDepositWholeSB,
    formatDualAmount,
    formatPaiseINR,
    formatSB,
    parseWholeRupeesInput,
} from "@/lib/sparebucksMoney";
import { useAuth } from "@/providers/AuthProvider";
import { sparebucksService } from "@/services";
import { SandboxModeBadge } from "./SpareBucksBadges";
import { SpareBucksSubNav } from "./SpareBucksSubNav";

const PRESET_AMOUNTS = [500, 1000, 2500, 5000];

export function AddFundsView({ role }) {
    const searchParams = useSearchParams();
    const { isDemo } = useAuth();
    const { toast } = useToast();
    const isFactory = role === "factory";
    const routes = role === "supplier" ? SUPPLIER_ROUTES : FACTORY_ROUTES;

    const queryOrderPaiseRaw = searchParams.get("orderAmount");
    const initialOrderRupees = React.useMemo(() => {
        if (!queryOrderPaiseRaw || !/^\d+$/.test(queryOrderPaiseRaw)) return "";
        const n = Number(queryOrderPaiseRaw);
        return Number.isSafeInteger(n) && n > 0 ? String(Math.floor(n / 100)) : "";
    }, [queryOrderPaiseRaw]);

    const [walletSummary, setWalletSummary] = React.useState(null);
    const [orderAmountInput, setOrderAmountInput] = React.useState(initialOrderRupees);
    const [amountInput, setAmountInput] = React.useState(() => {
        if (initialOrderRupees && isFactory) {
            const ord = parseWholeRupeesInput(initialOrderRupees);
            if (ord.ok) return String(computeMinDepositWholeSB(ord.amountInPaise));
        }
        return "1000";
    });
    const [submitting, setSubmitting] = React.useState(false);
    const [initiatedResult, setInitiatedResult] = React.useState(null);
    const [error, setError] = React.useState(null);

    React.useEffect(() => {
        if (isDemo) return;
        sparebucksService
            .getWalletSummary()
            .then(setWalletSummary)
            .catch(() => {});
    }, [isDemo]);

    const parsed = React.useMemo(() => parseWholeRupeesInput(amountInput), [amountInput]);
    const parsedOrder = React.useMemo(
        () => (orderAmountInput.trim() ? parseWholeRupeesInput(orderAmountInput) : null),
        [orderAmountInput]
    );
    const minDepositPaise =
        isFactory && parsedOrder?.ok ? computeMinDepositWholePaise(parsedOrder.amountInPaise) : 0;
    const minDepositSB =
        isFactory && parsedOrder?.ok ? computeMinDepositWholeSB(parsedOrder.amountInPaise) : 0;
    const belowMinDeposit =
        isFactory && parsedOrder?.ok && parsed.ok && parsed.amountInPaise < minDepositPaise;
    const isSandbox = walletSummary?.gatewayMode !== "live";

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!parsed.ok) {
            setError(parsed.error);
            return;
        }
        if (belowMinDeposit) {
            setError(`Deposit must be at least 50% of the order amount (${formatPaiseINR(minDepositPaise)} / ${formatSB(minDepositSB)}).`);
            return;
        }
        setSubmitting(true);
        setError(null);
        try {
            const res = await sparebucksService.addFunds({
                amountInPaise: parsed.amountInPaise,
                ...(isFactory && parsedOrder?.ok ? { orderAmountInPaise: parsedOrder.amountInPaise } : {}),
            });
            setInitiatedResult(res);
            toast({
                tone: "info",
                title: "Payment order initiated",
                description: "SpareBucks will be credited once the gateway confirms payment via signed webhook.",
            });
        } catch (err) {
            const msg = getErrorMessage(err, "Unable to initiate add-funds request.");
            setError(msg);
            toast({ tone: "error", title: "Initiation failed", description: msg });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div>
            <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="font-display text-3xl font-bold leading-none text-ink">
                        Add SpareBucks Funds
                    </h1>
                    <p className="mt-1.5 text-xs text-ink-muted">
                        Choose a preset or enter a whole-rupee amount · 1 SB = ₹1
                    </p>
                </div>
                <SandboxModeBadge isSandbox={isSandbox} />
            </header>

            <SpareBucksSubNav role={role} />

            {isDemo ? (
                <EmptyState
                    icon={Wallet}
                    title="Unavailable in demo mode"
                    description="Sign in with a live backend account to initiate verified SpareBucks top-up orders."
                />
            ) : (
                <div className="grid gap-6 lg:grid-cols-12">
                    <form
                        onSubmit={handleSubmit}
                        className="space-y-5 rounded-md border border-line bg-paper-raised p-5 shadow-card lg:col-span-7"
                    >
                        {isFactory ? (
                            <FormField
                                label="Order amount (for 50% trust deposit)"
                                optional
                                hint={
                                    parsedOrder?.ok
                                        ? `Minimum wallet deposit required: ${formatPaiseINR(minDepositPaise)} (${formatSB(minDepositSB)})`
                                        : "Enter an order total to auto-calculate the minimum 50% security deposit."
                                }
                                error={parsedOrder && !parsedOrder.ok ? parsedOrder.error : undefined}
                            >
                                {(fieldProps) => (
                                    <div className="flex gap-2">
                                        <div className="relative flex-1">
                                            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm font-semibold text-ink-muted">
                                                ₹
                                            </span>
                                            <input
                                                {...fieldProps}
                                                type="text"
                                                inputMode="numeric"
                                                value={orderAmountInput}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    setOrderAmountInput(val);
                                                    const nextOrd = parseWholeRupeesInput(val);
                                                    if (nextOrd.ok) {
                                                        setAmountInput(String(computeMinDepositWholeSB(nextOrd.amountInPaise)));
                                                    }
                                                    setError(null);
                                                }}
                                                placeholder="10000"
                                                className={fieldControlClass({ className: "pl-8 font-mono" })}
                                            />
                                        </div>
                                        {parsedOrder?.ok ? (
                                            <Button
                                                type="button"
                                                variant="secondary"
                                                size="md"
                                                onClick={() => setAmountInput(String(minDepositSB))}
                                            >
                                                Use 50%
                                            </Button>
                                        ) : null}
                                    </div>
                                )}
                            </FormField>
                        ) : null}

                        <div>
                            <p className="spec-label mb-2.5">Select preset amount (INR)</p>
                            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                                {PRESET_AMOUNTS.map((amt) => {
                                    const active = parsed.ok && parsed.spareBucks === amt;
                                    return (
                                        <button
                                            key={amt}
                                            type="button"
                                            onClick={() => {
                                                setAmountInput(String(amt));
                                                setError(null);
                                            }}
                                            className={`rounded-md border px-3 py-3 text-left transition-colors ${
                                                active
                                                    ? "border-petrol-600 bg-petrol-50 text-petrol-800"
                                                    : "border-line bg-paper hover:border-line-strong hover:text-ink"
                                            }`}
                                        >
                                            <span className="block font-display text-xl font-bold leading-none">
                                                ₹{amt.toLocaleString("en-IN")}
                                            </span>
                                            <span className="mt-1 block font-mono text-2xs text-ink-muted">
                                                {amt.toLocaleString("en-IN")} SB
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <FormField
                            label="Custom amount (whole INR)"
                            required
                            hint="No decimal paise allowed for SpareBucks credits (1 SB = ₹1 = 100 paise)."
                            error={
                                error ||
                                (!parsed.ok && amountInput !== ""
                                    ? parsed.error
                                    : belowMinDeposit
                                      ? `Minimum 50% deposit for this order is ${formatPaiseINR(minDepositPaise)} (${formatSB(minDepositSB)}).`
                                      : undefined)
                            }
                        >
                            {(fieldProps) => (
                                <div className="relative">
                                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm font-semibold text-ink-muted">
                                        ₹
                                    </span>
                                    <input
                                        {...fieldProps}
                                        type="text"
                                        inputMode="numeric"
                                        value={amountInput}
                                        onChange={(e) => {
                                            setAmountInput(e.target.value);
                                            setError(null);
                                        }}
                                        placeholder="2500"
                                        className={fieldControlClass({
                                            invalid: Boolean(error || (!parsed.ok && amountInput !== "")),
                                            className: "pl-8 font-mono text-base font-semibold",
                                        })}
                                    />
                                </div>
                            )}
                        </FormField>

                        <div className="rounded-md border border-line bg-paper p-4">
                            <p className="spec-label">Payment gateway</p>
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <p className="text-sm font-semibold text-ink">
                                        {isSandbox
                                            ? "SpareBucks Sandbox Gateway (Test Mode)"
                                            : "Razorpay Payment Aggregator"}
                                    </p>
                                    <p className="mt-0.5 text-xs text-ink-muted">
                                        {isSandbox
                                            ? "No real money is charged. Payment requires a signed server-side webhook confirmation."
                                            : "Secured server-verified UPI / NetBanking / Card payment order."}
                                    </p>
                                </div>
                                <Lock size={16} aria-hidden="true" className="text-petrol-700" />
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <Button
                                type="submit"
                                variant="primary"
                                size="lg"
                                loading={submitting}
                                loadingText="Creating payment order..."
                                disabled={!parsed.ok || belowMinDeposit}
                            >
                                {parsed.ok
                                    ? `Initiate Payment (${formatPaiseINR(parsed.amountInPaise)})`
                                    : "Enter valid amount"}
                            </Button>
                            <Button asChild variant="secondary" size="lg">
                                <Link href={routes.sparebucks}>Back to Wallet</Link>
                            </Button>
                        </div>
                    </form>

                    {/* Live Payment Summary */}
                    <aside className="space-y-4 lg:col-span-5">
                        <div className="rounded-md border border-line-strong bg-paper-elevated p-5 shadow-card">
                            <h2 className="spec-label text-petrol-700">Live Conversion &amp; Summary</h2>
                            <dl className="mt-4 space-y-3 text-sm">
                                <div className="flex items-center justify-between">
                                    <dt className="text-ink-muted">Current Available</dt>
                                    <dd className="text-right font-mono text-xs font-semibold text-ink">
                                        {formatPaiseINR(walletSummary?.wallet?.availableBalance ?? 0)}
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between">
                                    <dt className="text-ink-muted">Amount Entered</dt>
                                    <dd className="font-mono text-sm font-semibold text-ink">
                                        {parsed.ok ? formatPaiseINR(parsed.amountInPaise) : "—"}
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between border-t border-line-soft pt-3">
                                    <dt className="font-semibold text-ink">SpareBucks Credit</dt>
                                    <dd className="font-mono text-base font-bold text-petrol-700">
                                        {parsed.ok ? formatSB(parsed.spareBucks) : "—"}
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                    <dt className="text-ink-muted">Projected Balance (after webhook)</dt>
                                    <dd className="text-right font-mono text-xs font-medium text-ink-secondary">
                                        {parsed.ok
                                            ? formatPaiseINR(
                                                  (walletSummary?.wallet?.availableBalance ?? 0) +
                                                      parsed.amountInPaise
                                              )
                                            : "—"}
                                    </dd>
                                </div>
                            </dl>

                            <div className="mt-4 flex items-start gap-2 rounded-sm border border-steel-line bg-steel-soft/60 p-3 text-xs leading-relaxed text-steel">
                                <Info size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
                                <span>
                                    Your wallet balance is credited <strong>only after</strong> our backend
                                    verifies payment confirmation from the payment gateway.
                                </span>
                            </div>
                        </div>

                        {initiatedResult ? (
                            <div className="rounded-md border border-verified-line bg-verified-soft/50 p-5">
                                <div className="flex items-center gap-2 text-verified">
                                    <CheckCircle2 size={17} aria-hidden="true" />
                                    <h3 className="font-display text-lg font-bold">
                                        Order Initiated — Awaiting Confirmation
                                    </h3>
                                </div>
                                <dl className="mt-3 space-y-2 text-xs">
                                    <div className="flex justify-between gap-2">
                                        <dt className="text-ink-muted">Transaction ID</dt>
                                        <dd className="font-mono font-semibold text-ink">
                                            {initiatedResult.transaction?.transactionId}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <dt className="text-ink-muted">Gateway Order ID</dt>
                                        <dd className="font-mono font-semibold text-ink">
                                            {initiatedResult.paymentSession?.gatewayOrderId}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <dt className="text-ink-muted">Amount</dt>
                                        <dd className="font-mono font-semibold text-ink">
                                            {formatDualAmount(
                                                initiatedResult.transaction?.amountInPaise,
                                                initiatedResult.transaction?.spareBucks
                                            )}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <dt className="text-ink-muted">Status</dt>
                                        <dd className="font-mono font-semibold uppercase text-amber-ink">
                                            {initiatedResult.transaction?.status} (awaiting webhook)
                                        </dd>
                                    </div>
                                </dl>
                                {initiatedResult.paymentSession?.notice ? (
                                    <p className="mt-3 text-xs text-ink-muted">
                                        {initiatedResult.paymentSession.notice}
                                    </p>
                                ) : null}
                                <div className="mt-4">
                                    <Button asChild variant="secondary" size="sm" leftIcon={<ShieldCheck size={14} />}>
                                        <Link
                                            href={routes.sparebucksTransactionDetail(
                                                initiatedResult.transaction?.transactionId
                                            )}
                                        >
                                            Track transaction status
                                        </Link>
                                    </Button>
                                </div>
                            </div>
                        ) : null}
                    </aside>
                </div>
            )}
        </div>
    );
}
