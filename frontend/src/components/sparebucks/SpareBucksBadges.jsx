"use client";
import * as React from "react";
import { Badge } from "@/components/common/Badge";

const TXN_TYPE_META = {
    top_up: { label: "Added Funds", tone: "verified" },
    marketplace_payment: { label: "Payment", tone: "neutral" },
    dealer_receipt: { label: "Received Payment", tone: "primary" },
    marketplace_conversion: { label: "Marketplace Credit", tone: "verified" },
    bank_settlement: { label: "Bank Settlement", tone: "steel" },
    refund: { label: "Refund", tone: "amber" },
    reversal: { label: "Reversal", tone: "danger" },
    hold_lock: { label: "Hold Lock", tone: "amber" },
    hold_release: { label: "Hold Release", tone: "verified" },
};

const TXN_STATUS_META = {
    initiated: { label: "Initiated", tone: "steel" },
    pending: { label: "Pending", tone: "amber" },
    held: { label: "Held (48h)", tone: "amber" },
    completed: { label: "Completed", tone: "verified" },
    failed: { label: "Failed", tone: "danger" },
    reversed: { label: "Reversed", tone: "danger" },
    refunded: { label: "Refunded", tone: "steel" },
    locked: { label: "Locked", tone: "danger" },
};

const APPROVAL_META = {
    pending: { label: "Approval Pending", tone: "amber" },
    approved: { label: "Approved", tone: "verified" },
    rejected: { label: "Rejected", tone: "danger" },
};

const ELIGIBILITY_META = {
    not_started: { label: "Awaiting Payment", tone: "neutral" },
    holding: { label: "48h Hold Active", tone: "amber" },
    awaiting_approval: { label: "Awaiting Approval", tone: "danger" },
    restricted_rejected: { label: "Restricted (Rejected)", tone: "danger" },
    eligible: { label: "Eligible to Choose", tone: "verified" },
    converted_marketplace: { label: "In Marketplace SB", tone: "primary" },
    settlement_requested: { label: "Settlement Queued", tone: "steel" },
    settled: { label: "Settled", tone: "verified" },
    refunded: { label: "Refunded", tone: "steel" },
};

const SETTLEMENT_STATUS_META = {
    pending: { label: "Pending", tone: "amber" },
    processing: { label: "Processing", tone: "steel" },
    test_submitted: { label: "Test Submitted", tone: "amber" },
    completed: { label: "Completed", tone: "verified" },
    failed: { label: "Failed", tone: "danger" },
    reversed: { label: "Reversed", tone: "danger" },
};

const BANK_STATUS_META = {
    unverified: { label: "Unverified", tone: "neutral" },
    pending: { label: "Pending Verify", tone: "amber" },
    verified: { label: "Verified", tone: "verified" },
    failed: { label: "Verification Failed", tone: "danger" },
};

export function WalletTxnTypeBadge({ type }) {
    const meta = TXN_TYPE_META[type] ?? { label: type || "Transaction", tone: "neutral" };
    return <Badge tone={meta.tone} size="sm" mono={false}>{meta.label}</Badge>;
}

export function WalletTxnStatusBadge({ status }) {
    const meta = TXN_STATUS_META[status] ?? { label: status || "Unknown", tone: "neutral" };
    return <Badge tone={meta.tone} size="sm">{meta.label}</Badge>;
}

export function ApprovalStatusBadge({ status, escalated }) {
    const meta = APPROVAL_META[status] ?? { label: status || "Pending", tone: "neutral" };
    return (
        <span className="inline-flex flex-wrap items-center gap-1">
            <Badge tone={meta.tone} size="sm">{meta.label}</Badge>
            {escalated ? <Badge tone="danger" size="sm">Escalated</Badge> : null}
        </span>
    );
}

export function EligibilityBadge({ state }) {
    const meta = ELIGIBILITY_META[state] ?? { label: state || "Unknown", tone: "neutral" };
    return <Badge tone={meta.tone} size="sm">{meta.label}</Badge>;
}

export function SettlementStatusBadge({ status }) {
    const meta = SETTLEMENT_STATUS_META[status] ?? { label: status || "Pending", tone: "neutral" };
    return <Badge tone={meta.tone} size="sm">{meta.label}</Badge>;
}

export function BankVerificationBadge({ status }) {
    const meta = BANK_STATUS_META[status] ?? { label: status || "Unverified", tone: "neutral" };
    return <Badge tone={meta.tone} size="sm">{meta.label}</Badge>;
}

export function SandboxModeBadge({ isSandbox }) {
    if (!isSandbox) {
        return <Badge tone="verified" size="sm">Live Gateway</Badge>;
    }
    return <Badge tone="amber" size="sm">Sandbox · Test Mode</Badge>;
}
