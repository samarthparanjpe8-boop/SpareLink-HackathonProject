import * as React from "react";
import { AVAILABILITY_META, CONDITION_META, REQUEST_STATUS_META, SUPPLIER_TYPE_BY_CODE, TRANSACTION_STATUS_META, VERIFICATION_META, } from "@/constants";
import { cn } from "@/lib/utils";
const TONE_CLASSES = {
    neutral: "border-line bg-paper-sunk text-ink-secondary",
    primary: "border-petrol-200 bg-petrol-50 text-petrol-700",
    oem: "border-petrol-700 bg-petrol-700 text-paper-raised",
    verified: "border-verified-line bg-verified-soft text-verified",
    info: "border-steel-line bg-steel-soft text-steel",
    danger: "border-danger-line bg-danger-soft text-danger",
    amber: "border-amber-line bg-amber-soft text-amber-ink",
    signal: "border-signal-line bg-signal-soft text-signal-strong",
    muted: "border-line-soft bg-paper text-ink-muted",
    outline: "border-ink/30 bg-transparent text-ink",
};
const SIZE_CLASSES = {
    sm: "min-h-5 gap-1 px-1.5 py-0.5 text-2xs leading-4",
    md: "min-h-6 gap-1.5 px-2 py-0.5 text-2xs leading-4",
};
/**
 * Compact spec-sheet tag. Radii stay at 2px so badges read as stamped
 * marks, not decorative pills. Prefer the semantic badges below in pages.
 */
export function Badge({ tone = "neutral", size = "sm", marker = false, mono = true, className, children, ...rest }) {
    return (<span className={cn("inline-flex max-w-full items-center justify-center whitespace-nowrap rounded-xs border font-semibold align-middle", mono && "font-mono uppercase tracking-[0.06em]", TONE_CLASSES[tone], SIZE_CLASSES[size], className)} {...rest}>
      {marker ? <span aria-hidden="true" className="size-1.5 shrink-0 rounded-[1px] bg-current"/> : null}
      {children}
    </span>);
}
export function ConditionBadge({ condition, supplierType, size = "sm", className }) {
    const meta = CONDITION_META[condition];
    const amber = meta.tone === "amber" || supplierType === "refurbished_used";
    return (<Badge tone={amber ? "amber" : "neutral"} size={size} marker={amber} className={cn(amber && "font-bold", className)}>
      {meta.label}
    </Badge>);
}
const VERIFICATION_TONE = {
    unverified: "neutral",
    pending: "info",
    verified: "verified",
    rejected: "danger",
};
export function VerificationBadge({ status, size = "sm", className }) {
    const meta = VERIFICATION_META[status];
    return (<Badge tone={VERIFICATION_TONE[status]} size={size} marker={status === "verified"} className={className}>
      {meta.label}
    </Badge>);
}
const SUPPLIER_TYPE_TONE = {
    general_dealer: "neutral",
    industry_specialised: "info",
    oem_supplier: "oem",
    industrial_distributor: "primary",
    authorised_dealer: "info",
    repair_maintenance: "neutral",
    refurbished_used: "amber",
    custom_manufacturing: "primary",
};
export function SupplierTypeBadge({ type, compact = false, size = "sm", className }) {
    const meta = SUPPLIER_TYPE_BY_CODE[type];
    const isRefurbished = meta.isRefurbishedDealer;
    return (<Badge tone={SUPPLIER_TYPE_TONE[type]} size={size} marker={isRefurbished} className={cn(isRefurbished && "font-bold", className)}>
      {compact ? meta.shortLabel : meta.label}
    </Badge>);
}
/* ------------------------------------------------------------------ */
/* Request status                                                      */
/* ------------------------------------------------------------------ */
const STATUS_TONE_TO_BADGE = {
    neutral: "neutral",
    primary: "primary",
    verified: "verified",
    info: "info",
    success: "primary",
    danger: "danger",
    muted: "muted",
};
export function RequestStatusBadge({ status, size = "sm", className }) {
    const meta = REQUEST_STATUS_META[status];
    return (<Badge tone={STATUS_TONE_TO_BADGE[meta.tone]} size={size} marker className={className}>
      {meta.label}
    </Badge>);
}
export function TransactionStatusBadge({ status, size = "sm", className }) {
    const meta = TRANSACTION_STATUS_META[status];
    return (<Badge tone={STATUS_TONE_TO_BADGE[meta.tone]} size={size} marker className={className}>
      {meta.label}
    </Badge>);
}
const AVAILABILITY_TONE = {
    in_stock: "verified",
    low_stock: "signal",
    out_of_stock: "muted",
    made_to_order: "info",
};
export function AvailabilityBadge({ status, size = "sm", className }) {
    const meta = AVAILABILITY_META[status];
    const tone = meta.tone === "amber" ? "amber" : AVAILABILITY_TONE[status];
    return (<Badge tone={tone} size={size} marker={status === "low_stock"} className={className}>
      {meta.label}
    </Badge>);
}
