/**
 * Integer-safe currency and SpareBucks display helpers.
 * Conversion rule: 1 SpareBuck (SB) = ₹1 INR = 100 paise.
 * Zero floating-point arithmetic is used for conversion or display.
 */

const INR_INT_FORMATTER = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
});

export function paiseToParts(paise) {
    const safe = typeof paise === "number" && Number.isSafeInteger(paise) ? paise : 0;
    const negative = safe < 0;
    const abs = Math.abs(safe);
    const rem = abs % 100;
    const rupees = (abs - rem) / 100;
    return { negative, rupees, paiseRemainder: rem };
}

export function formatPaiseINR(paise) {
    const { negative, rupees, paiseRemainder } = paiseToParts(paise);
    const whole = INR_INT_FORMATTER.format(rupees);
    const prefix = negative ? "-₹" : "₹";
    if (paiseRemainder === 0) return `${prefix}${whole}`;
    return `${prefix}${whole}.${String(paiseRemainder).padStart(2, "0")}`;
}

export function formatSB(spareBucks) {
    const safe = typeof spareBucks === "number" && Number.isSafeInteger(spareBucks) ? spareBucks : 0;
    return `${INR_INT_FORMATTER.format(safe)} SB`;
}

export function paiseToFloorSB(paise) {
    const safe = typeof paise === "number" && Number.isSafeInteger(paise) && paise > 0 ? paise : 0;
    return (safe - (safe % 100)) / 100;
}

export function formatDualAmount(paise, explicitSpareBucks) {
    const sb = typeof explicitSpareBucks === "number" && Number.isSafeInteger(explicitSpareBucks)
        ? explicitSpareBucks
        : paiseToFloorSB(paise);
    return `${formatPaiseINR(paise)} = ${formatSB(sb)}`;
}

/**
 * Safely parses a user-entered whole-rupee integer string (e.g. "2500")
 * into exact integer paise (250000) without floating-point math.
 */
export function parseWholeRupeesInput(raw) {
    const cleaned = String(raw ?? "").replace(/,/g, "").trim();
    if (!cleaned) return { ok: false, error: "Enter an amount in INR." };
    if (!/^\d+$/.test(cleaned)) {
        return { ok: false, error: "Enter a whole rupee amount (no decimals; 1 SB = ₹1)." };
    }
    const value = Number(cleaned);
    if (!Number.isSafeInteger(value) || value <= 0) {
        return { ok: false, error: "Amount must be greater than ₹0." };
    }
    if (value > 10_000_000) {
        return { ok: false, error: "Maximum single top-up is ₹1,00,00,000 (10,000,000 SB)." };
    }
    return { ok: true, spareBucks: value, amountInPaise: value * 100 };
}

export function parseLegacyPriceToPaise(price) {
    if (price === null || price === undefined) return 0;
    const raw = String(price).trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) return 0;
    const [whole, frac = ""] = raw.split(".");
    const num = Number(`${whole}${frac.padEnd(2, "0")}`);
    return Number.isSafeInteger(num) ? num : 0;
}

export function formatUtcTimestamp(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return `${d.toISOString().slice(0, 19).replace("T", " ")} UTC`;
}

export function formatCountdownMs(ms) {
    if (!Number.isFinite(ms) || ms <= 0) return "00h 00m 00s";
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
}

export function makeIdempotencyKey(prefix = "sb") {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return `${prefix}-${crypto.randomUUID()}`;
    }
    return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 12)}`;
}

/**
 * Exact integer ceiling for 50% factory security deposit (whole-rupee SB multiple).
 */
export function computeMinDepositWholePaise(orderTotalPaise) {
    const safe = typeof orderTotalPaise === "number" && Number.isSafeInteger(orderTotalPaise) && orderTotalPaise > 0
        ? orderTotalPaise
        : 0;
    if (safe === 0) return 0;
    const minPaise = Math.floor((safe + 1) / 2);
    const rem = minPaise % 100;
    const roundedUp = rem === 0 ? minPaise : minPaise + (100 - rem);
    return Math.min(roundedUp, safe);
}

export function computeMinDepositWholeSB(orderTotalPaise) {
    return paiseToFloorSB(computeMinDepositWholePaise(orderTotalPaise));
}
