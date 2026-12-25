"use client";
import * as React from "react";
import { Clock, Lock, ShieldCheck } from "lucide-react";
import { formatCountdownMs } from "@/lib/sparebucksMoney";

/**
 * Displays the server-controlled 48-hour UTC holding-period countdown.
 * Purely informational: NEVER unlocks settlement actions on the client when
 * the timer reaches 00h 00m 00s — eligibility always comes from the backend.
 */
export function HoldingCountdown({ holdingEndTime, eligibilityCheck }) {
    const endMs = holdingEndTime ? new Date(holdingEndTime).getTime() : null;
    const [nowMs, setNowMs] = React.useState(() => Date.now());

    React.useEffect(() => {
        if (!endMs || Number.isNaN(endMs)) return undefined;
        if (endMs <= Date.now()) return undefined;
        const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, [endMs]);

    const state = eligibilityCheck?.state;

    if (state === "eligible") {
        return (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-verified">
                <ShieldCheck size={14} aria-hidden="true" />
                Eligible (server verified)
            </span>
        );
    }

    if (state === "restricted_rejected" || state === "refunded") {
        return (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-danger">
                <Lock size={14} aria-hidden="true" />
                {state === "refunded" ? "Refunded" : "Restricted — Rejected"}
            </span>
        );
    }

    if (state === "settled" || state === "converted_marketplace" || state === "settlement_requested") {
        return (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-steel">
                <ShieldCheck size={14} aria-hidden="true" />
                {state === "settled"
                    ? "Settled"
                    : state === "converted_marketplace"
                      ? "Converted to SB"
                      : "Settlement queued"}
            </span>
        );
    }

    if (!endMs || Number.isNaN(endMs)) {
        return <span className="font-mono text-xs text-ink-faint">Awaiting payment confirmation</span>;
    }

    const remaining = Math.max(0, endMs - nowMs);
    if (remaining > 0) {
        return (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-amber-ink">
                <Clock size={14} aria-hidden="true" />
                {formatCountdownMs(remaining)} left
            </span>
        );
    }

    return (
        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-danger">
            <Lock size={14} aria-hidden="true" />
            48h elapsed · awaiting server clearance
        </span>
    );
}
