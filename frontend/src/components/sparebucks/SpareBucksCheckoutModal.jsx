"use client";
import * as React from "react";
import Link from "next/link";
import { CheckCircle2, CreditCard, Info, ShieldCheck, Wallet } from "lucide-react";
import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { useToast } from "@/components/common/Toast";
import { FACTORY_ROUTES, SUPPLIER_ROUTES } from "@/constants/routes";
import { getErrorMessage } from "@/lib/errors";
import {
    computeMinDepositWholePaise,
    computeMinDepositWholeSB,
    formatPaiseINR,
    formatSB,
    paiseToFloorSB,
    parseLegacyPriceToPaise,
} from "@/lib/sparebucksMoney";
import { useAuth } from "@/providers/AuthProvider";
import { sparebucksService } from "@/services";

/**
 * Optional SpareBucks Marketplace Checkout Modal.
 * Enforces the factory minimum 50% security deposit (token of trust) when using SpareBucks.
 */
export function SpareBucksCheckoutModal({ part, open, onOpenChange, onSuccess }) {
    const { role, isDemo } = useAuth();
    const { toast } = useToast();
    const isFactory = role === "factory";
    const routes = role === "supplier" ? SUPPLIER_ROUTES : FACTORY_ROUTES;

    const minQty = Math.max(1, part?.minimumOrderQuantity || 1);
    const maxQty = Math.max(minQty, part?.availableQuantity || minQty);

    const [quantity, setQuantity] = React.useState(minQty);
    const [useSpareBucks, setUseSpareBucks] = React.useState(true);
    const [depositInputSb, setDepositInputSb] = React.useState("");
    const [wallet, setWallet] = React.useState(null);
    const [loadingWallet, setLoadingWallet] = React.useState(false);
    const [submitting, setSubmitting] = React.useState(false);
    const [error, setError] = React.useState(null);
    const [result, setResult] = React.useState(null);

    const unitPricePaise = part ? parseLegacyPriceToPaise(part.price) : 0;
    const totalPaise = unitPricePaise * quantity;
    const totalWholeSB = paiseToFloorSB(totalPaise);
    const totalWholeRupee = totalPaise % 100 === 0;
    const minDepositPaise = isFactory ? computeMinDepositWholePaise(totalPaise) : 0;
    const minDepositSB = isFactory ? computeMinDepositWholeSB(totalPaise) : 0;

    React.useEffect(() => {
        if (!open || !part) return;
        const startQty = Math.max(1, part.minimumOrderQuantity || 1);
        const startTotal = parseLegacyPriceToPaise(part.price) * startQty;
        setQuantity(startQty);
        setError(null);
        setResult(null);
        setUseSpareBucks(true);
        setDepositInputSb(String(paiseToFloorSB(startTotal)));
        if (isDemo) return;
        setLoadingWallet(true);
        sparebucksService
            .getWallet()
            .then(setWallet)
            .catch(() => setWallet(null))
            .finally(() => setLoadingWallet(false));
    }, [open, part, isDemo]);

    React.useEffect(() => {
        if (!open || !part) return;
        if (isFactory) {
            setDepositInputSb(String(totalWholeRupee ? totalWholeSB : minDepositSB));
        } else {
            setDepositInputSb(String(totalWholeSB));
        }
    }, [quantity, isFactory, open, part, totalWholeRupee, totalWholeSB, minDepositSB]);

    if (!part) return null;

    const availablePaise = wallet?.availableBalance ?? 0;
    const availableWholeSB = paiseToFloorSB(availablePaise);

    const cleanedDeposit = depositInputSb.trim();
    const isDepositInt = /^\d+$/.test(cleanedDeposit);
    const requestedDepositSB = isDepositInt ? Number(cleanedDeposit) : 0;
    const requestedDepositPaise = requestedDepositSB * 100;

    const isPartial = useSpareBucks && requestedDepositPaise < totalPaise;
    const walletDeductedPaise = useSpareBucks ? requestedDepositPaise : 0;
    const gatewayDuePaise = useSpareBucks ? Math.max(0, totalPaise - walletDeductedPaise) : totalPaise;
    const remainingAfterPaise = Math.max(0, availablePaise - walletDeductedPaise);

    let depositError = null;
    if (useSpareBucks) {
        if (!isDepositInt || requestedDepositSB <= 0) {
            depositError = "Enter a valid whole-rupee SpareBucks amount.";
        } else if (requestedDepositPaise > totalPaise) {
            depositError = "Amount cannot exceed total order value.";
        } else if (isFactory && requestedDepositPaise < minDepositPaise) {
            depositError = `Minimum 50% security deposit required: ${formatPaiseINR(minDepositPaise)} (${formatSB(minDepositSB)}).`;
        } else if (!isFactory && !isPartial && !totalWholeRupee) {
            depositError = "Order includes paise; reduce SB to whole rupees or pay via gateway.";
        } else if (walletDeductedPaise > availablePaise) {
            depositError = isFactory
                ? `Insufficient wallet balance for this deposit (available: ${formatPaiseINR(availablePaise)}).`
                : `Insufficient SpareBucks balance (available: ${formatPaiseINR(availablePaise)}).`;
        }
    }

    const walletShortOfMin = isFactory && useSpareBucks && availablePaise < minDepositPaise;

    const applyPercent = (percent) => {
        if (percent === 100) {
            setDepositInputSb(String(totalWholeSB));
        } else if (percent === 50) {
            setDepositInputSb(String(minDepositSB));
        } else {
            const raw = Math.floor((totalPaise * percent + 99) / 100);
            const rem = raw % 100;
            const rounded = rem === 0 ? raw : raw + (100 - rem);
            setDepositInputSb(String(paiseToFloorSB(Math.min(rounded, totalPaise))));
        }
        setError(null);
    };

    const handlePay = async () => {
        if (isDemo) {
            setError("Sign in with a live account to place SpareBucks orders.");
            return;
        }
        if (depositError) {
            setError(depositError);
            return;
        }
        setSubmitting(true);
        setError(null);
        try {
            const payload = {
                productId: part._id,
                quantity,
                useSpareBucks,
                allowPartialPayment: isPartial,
                ...(useSpareBucks ? { spareBucksToUse: requestedDepositSB } : {}),
            };
            const data = await sparebucksService.payMarketplaceOrder(payload);
            setResult(data);
            toast({
                tone: data.paymentRequired ? "info" : "success",
                title: data.paymentRequired
                    ? "Order initiated — trust deposit reserved"
                    : "Order paid with SpareBucks",
                description: `Order ${data.order.orderId} created.`,
            });
            onSuccess?.(data);
        } catch (err) {
            const msg = getErrorMessage(err, "Unable to complete marketplace checkout.");
            setError(msg);
            toast({ tone: "error", title: "Checkout failed", description: msg });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal
            open={open}
            onOpenChange={onOpenChange}
            size="lg"
            title={part.name}
            description={`Part no. ${part.partNumber} · Price verified server-side`}
            footer={
                result ? (
                    <>
                        <Button variant="secondary" onClick={() => onOpenChange(false)}>
                            Close
                        </Button>
                        <Button asChild variant="primary">
                            <Link
                                href={
                                    result.order?.buyerTransactionId
                                        ? routes.sparebucksTransactionDetail(result.order.buyerTransactionId)
                                        : routes.sparebucksTransactions
                                }
                                onClick={() => onOpenChange(false)}
                            >
                                View Transaction
                            </Link>
                        </Button>
                    </>
                ) : (
                    <>
                        <Button variant="secondary" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            loading={submitting}
                            loadingText="Processing..."
                            disabled={
                                isDemo ||
                                loadingWallet ||
                                Boolean(depositError) ||
                                part.availabilityStatus === "out_of_stock"
                            }
                            onClick={handlePay}
                        >
                            {useSpareBucks
                                ? gatewayDuePaise > 0
                                    ? `Lock ${formatPaiseINR(walletDeductedPaise)} + Gateway ${formatPaiseINR(gatewayDuePaise)}`
                                    : `Pay ${formatPaiseINR(totalPaise)}`
                                : `Continue with Gateway (${formatPaiseINR(totalPaise)})`}
                        </Button>
                    </>
                )
            }
        >
            {result ? (
                <div className="space-y-4">
                    <div className="flex items-start gap-3 rounded-md border border-verified-line bg-verified-soft/60 p-4 text-verified">
                        <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
                        <div>
                            <p className="font-display text-xl font-bold leading-none">
                                {result.paymentRequired
                                    ? "Trust Deposit Reserved — Awaiting Gateway"
                                    : "Payment Confirmed & Held (48h + Approval)"}
                            </p>
                            <p className="mt-1 text-xs text-ink-secondary">
                                Order ID: <span className="font-mono font-semibold">{result.order.orderId}</span>
                            </p>
                        </div>
                    </div>
                    <dl className="grid grid-cols-2 gap-3 rounded-md border border-line bg-paper p-4 text-xs">
                        <div>
                            <dt className="spec-label">Total Order</dt>
                            <dd className="mt-1 font-mono font-semibold text-ink">
                                {formatPaiseINR(result.order.amountInPaise)}
                            </dd>
                        </div>
                        {result.order.securityDepositInPaise > 0 ? (
                            <div>
                                <dt className="spec-label">Security Deposit</dt>
                                <dd className="mt-1 font-mono font-semibold text-petrol-700">
                                    {formatPaiseINR(result.order.securityDepositInPaise)} ({formatSB(result.order.spareBucksAmount)})
                                </dd>
                            </div>
                        ) : null}
                        <div>
                            <dt className="spec-label">Payment Status</dt>
                            <dd className="mt-1 font-mono font-semibold uppercase text-ink">
                                {result.order.paymentStatus}
                            </dd>
                        </div>
                        <div>
                            <dt className="spec-label">Approval Status</dt>
                            <dd className="mt-1 font-mono font-semibold uppercase text-amber-ink">
                                {result.order.purchaseApprovalStatus}
                            </dd>
                        </div>
                    </dl>
                    {result.note ? <p className="text-xs text-ink-muted">{result.note}</p> : null}
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-line bg-paper p-3.5">
                        <div>
                            <p className="spec-label">Unit Price</p>
                            <p className="mt-1 font-mono text-base font-bold text-ink">
                                {formatPaiseINR(unitPricePaise)}
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            <label htmlFor="sb-checkout-qty" className="spec-label">
                                Qty (MOQ {minQty})
                            </label>
                            <input
                                id="sb-checkout-qty"
                                type="number"
                                min={minQty}
                                max={maxQty}
                                step={1}
                                value={quantity}
                                onChange={(e) => {
                                    const next = Math.max(minQty, Math.min(maxQty, Math.floor(Number(e.target.value) || minQty)));
                                    setQuantity(next);
                                }}
                                className={fieldControlClass({ className: "w-24 font-mono text-center" })}
                            />
                        </div>
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                        <button
                            type="button"
                            onClick={() => {
                                setUseSpareBucks(true);
                                setError(null);
                            }}
                            className={`flex items-start gap-2.5 rounded-md border p-3.5 text-left transition-colors ${
                                useSpareBucks
                                    ? "border-petrol-600 bg-petrol-50 text-petrol-800"
                                    : "border-line bg-paper-raised text-ink-secondary hover:border-line-strong"
                            }`}
                        >
                            <Wallet size={17} className="mt-0.5 shrink-0" />
                            <div>
                                <p className="text-sm font-semibold">
                                    {isFactory ? "SpareBucks Security Deposit" : "Pay with SpareBucks"}
                                </p>
                                <p className="mt-0.5 text-xs text-ink-muted">
                                    {isFactory
                                        ? `Lock at least 50% (${formatPaiseINR(minDepositPaise)}) · 1 SB = ₹1`
                                        : "Optional wallet credit · 1 SB = ₹1"}
                                </p>
                            </div>
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setUseSpareBucks(false);
                                setError(null);
                            }}
                            className={`flex items-start gap-2.5 rounded-md border p-3.5 text-left transition-colors ${
                                !useSpareBucks
                                    ? "border-petrol-600 bg-petrol-50 text-petrol-800"
                                    : "border-line bg-paper-raised text-ink-secondary hover:border-line-strong"
                            }`}
                        >
                            <CreditCard size={17} className="mt-0.5 shrink-0" />
                            <div>
                                <p className="text-sm font-semibold">Alternative Payment Gateway</p>
                                <p className="mt-0.5 text-xs text-ink-muted">
                                    Pay full amount via gateway order
                                </p>
                            </div>
                        </button>
                    </div>

                    {useSpareBucks ? (
                        <div className="space-y-3 rounded-md border border-line bg-paper p-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                                    <ShieldCheck size={14} className="text-petrol-700" />
                                    {isFactory
                                        ? `Security deposit (min 50%: ${formatPaiseINR(minDepositPaise)})`
                                        : "SpareBucks amount to apply"}
                                </span>
                                <div className="flex gap-1.5">
                                    {[50, 75, 100].map((pct) => (
                                        <button
                                            key={pct}
                                            type="button"
                                            onClick={() => applyPercent(pct)}
                                            className="rounded-xs border border-line-strong bg-paper-raised px-2 py-0.5 font-mono text-2xs font-semibold text-ink-secondary hover:border-petrol-600 hover:text-petrol-700"
                                        >
                                            {pct}%
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="relative">
                                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm font-semibold text-ink-muted">
                                    ₹
                                </span>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    aria-label="Security deposit amount in INR"
                                    value={depositInputSb}
                                    onChange={(e) => {
                                        setDepositInputSb(e.target.value);
                                        setError(null);
                                    }}
                                    className={fieldControlClass({
                                        invalid: Boolean(depositError),
                                        className: "pl-8 font-mono font-semibold",
                                    })}
                                />
                            </div>
                            <p className="text-xs text-ink-muted">
                                Held in your wallet as a token of trust until approval and settlement. Remainder (if any) is paid through the gateway.
                            </p>
                        </div>
                    ) : null}

                    <dl className="space-y-2 rounded-md border border-line bg-paper-raised p-4 text-sm">
                        <div className="flex justify-between">
                            <dt className="text-ink-muted">Product Total</dt>
                            <dd className="font-mono font-semibold text-ink">{formatPaiseINR(totalPaise)}</dd>
                        </div>
                        <div className="flex justify-between">
                            <dt className="text-ink-muted">Available Balance</dt>
                            <dd className="text-right font-mono font-semibold text-ink">
                                {loadingWallet ? "Loading..." : (
                                    <>
                                        {formatPaiseINR(availablePaise)}{" "}
                                        <span className="text-xs font-normal text-ink-muted">({formatSB(availableWholeSB)})</span>
                                    </>
                                )}
                            </dd>
                        </div>
                        <div className="flex justify-between border-t border-line-soft pt-2">
                            <dt className="text-ink-muted">
                                {isFactory && useSpareBucks ? "Trust Deposit Locked" : "Amount Deducted"}
                            </dt>
                            <dd className="text-right font-mono font-semibold text-petrol-700">
                                {useSpareBucks ? `${formatPaiseINR(walletDeductedPaise)} (${formatSB(requestedDepositSB)})` : "₹0 (0 SB)"}
                            </dd>
                        </div>
                        {gatewayDuePaise > 0 ? (
                            <div className="flex justify-between">
                                <dt className="text-ink-muted">Due via Payment Gateway</dt>
                                <dd className="font-mono font-semibold text-ink">{formatPaiseINR(gatewayDuePaise)}</dd>
                            </div>
                        ) : null}
                        <div className="flex justify-between">
                            <dt className="text-ink-muted">Remaining Balance</dt>
                            <dd className="text-right font-mono font-semibold text-ink">
                                {formatPaiseINR(useSpareBucks ? remainingAfterPaise : availablePaise)}{" "}
                                <span className="text-xs font-normal text-ink-muted">
                                    ({formatSB(paiseToFloorSB(useSpareBucks ? remainingAfterPaise : availablePaise))})
                                </span>
                            </dd>
                        </div>
                    </dl>

                    {walletShortOfMin ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-line bg-amber-soft/60 p-3 text-xs text-amber-ink">
                            <span className="flex items-start gap-2">
                                <Info size={14} className="mt-0.5 shrink-0" />
                                <span>
                                    Top up at least {formatPaiseINR(minDepositPaise)} ({formatSB(minDepositSB)}) to meet the 50% order deposit requirement.
                                </span>
                            </span>
                            <Button asChild variant="secondary" size="sm">
                                <Link
                                    href={`${FACTORY_ROUTES.sparebucksAddFunds}?orderAmount=${totalPaise}`}
                                    onClick={() => onOpenChange(false)}
                                >
                                    Top Up ≥ {formatPaiseINR(minDepositPaise)}
                                </Link>
                            </Button>
                        </div>
                    ) : depositError ? (
                        <p className="rounded-md border border-danger-line bg-danger-soft p-3 text-xs text-danger">
                            {depositError}
                        </p>
                    ) : null}

                    {error && error !== depositError ? (
                        <p className="rounded-md border border-danger-line bg-danger-soft p-3 text-xs text-danger">
                            {error}
                        </p>
                    ) : null}
                </div>
            )}
        </Modal>
    );
}
