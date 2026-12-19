"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  ClipboardList,
  Info,
  Loader2,
  ReceiptText,
  Send,
  Trash2,
  TrendingUp,
  User,
} from "lucide-react";

import {
  AvailabilityBadge,
  Badge,
  RequestStatusBadge,
  SupplierTypeBadge,
  TransactionStatusBadge,
  VerificationBadge,
} from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { formatDate, formatDistance, formatMoney } from "@/lib/formatters";
import { useAuth } from "@/providers/AuthProvider";
import { aiService } from "@/services/ai.service";

import { ChatMessageBody } from "./ChatMessageBody";

const FACTORY_PROMPTS = [
  "Find spare parts for my machinery.",
  "Analyse my purchase history.",
  "Predict my next month's requirements.",
  "Show pending requests.",
];

const SUPPLIER_PROMPTS = [
  "Analyse my sales.",
  "What should I restock?",
  "Show my most requested products.",
  "Which industries generate the most demand?",
];

const INTENT_LABELS = {
  SEARCH_PARTS: "Part search",
  FIND_SUPPLIERS: "Supplier match",
  GET_TRANSACTION_HISTORY: "Transactions",
  ANALYSE_PURCHASES: "Purchase analysis",
  PREDICT_DEMAND: "Demand estimate",
  GET_PENDING_REQUESTS: "Pending requests",
  ANALYSE_INVENTORY: "Inventory analysis",
  GET_RESTOCK_RECOMMENDATIONS: "Restock analysis",
};

function PartResultCard({ card, role }) {
  const href =
    role === "factory"
      ? `/factory/parts?q=${encodeURIComponent(card.partNumber || card.name)}`
      : "/supplier/inventory";
  return (
    <Link
      href={href}
      className="block rounded-md border border-line bg-paper-elevated p-3 transition-colors hover:border-petrol-600"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{card.name}</p>
          <p className="part-number text-2xs text-ink-muted">
            {card.partNumber} {card.manufacturer ? `· ${card.manufacturer}` : ""}
          </p>
        </div>
        <AvailabilityBadge status={card.availabilityStatus} />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono font-semibold text-ink">{formatMoney(card.price, card.currency)}</span>
        <span className="text-ink-muted">
          Qty {card.availableQuantity} · {card.supplierName}
          {typeof card.distanceKm === "number" ? ` · ${formatDistance(card.distanceKm)}` : ""}
        </span>
      </div>
    </Link>
  );
}

function SupplierResultCard({ card }) {
  return (
    <Link
      href={`/suppliers/${encodeURIComponent(card.supplierId)}`}
      className="block rounded-md border border-line bg-paper-elevated p-3 transition-colors hover:border-petrol-600"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="truncate text-sm font-semibold text-ink">{card.businessName}</p>
        <VerificationBadge status={card.verificationStatus} />
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        <SupplierTypeBadge type={card.supplierType} compact />
        <span className="text-xs text-ink-muted">
          {[card.city, card.state].filter(Boolean).join(", ")}
          {typeof card.distanceKm === "number" ? ` · ${formatDistance(card.distanceKm)}` : ""}
        </span>
      </div>
    </Link>
  );
}

function StockoutRiskCard({ card }) {
  const isHigh = card.riskLevel === "high" || card.availableQuantity === 0;
  return (
    <Link
      href="/supplier/inventory"
      className={`block min-w-0 overflow-hidden rounded-md border p-3 transition-colors ${
        isHigh
          ? "border-danger-line bg-danger-soft/55 hover:border-danger"
          : "border-amber-line bg-amber-soft/55 hover:border-amber-ink"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-semibold leading-snug text-ink">{card.name}</p>
          {card.partNumber ? (
            <p className="part-number mt-0.5 truncate text-2xs text-ink-muted">{card.partNumber}</p>
          ) : null}
        </div>
        <Badge tone={isHigh ? "danger" : "amber"} size="sm" marker className="shrink-0">
          {isHigh ? "High risk" : "Medium risk"}
        </Badge>
      </div>
      <dl className="mt-2.5 grid grid-cols-3 gap-2 border-t border-line/60 pt-2 text-xs">
        <div className="min-w-0">
          <dt className="spec-label truncate">In stock</dt>
          <dd className={`mt-0.5 font-mono font-semibold ${isHigh ? "text-danger" : "text-ink"}`}>
            {card.availableQuantity}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="spec-label truncate">Threshold</dt>
          <dd className="mt-0.5 font-mono text-ink-secondary">{card.lowStockThreshold}</dd>
        </div>
        <div className="min-w-0">
          <dt className="spec-label truncate">Restock</dt>
          <dd className="mt-0.5 font-mono font-semibold text-petrol-800">+{card.recommendedRestockQty}</dd>
        </div>
      </dl>
    </Link>
  );
}

function ForecastResultCard({ card, role, compact }) {
  const overdue = typeof card.daysUntilReorder === "number" && card.daysUntilReorder <= 0;
  const href =
    role === "supplier"
      ? "/supplier/intelligence"
      : `/factory/parts?q=${encodeURIComponent(card.partNumber || card.name)}`;
  return (
    <Link
      href={href}
      className="block min-w-0 overflow-hidden rounded-md border border-line bg-paper-elevated p-3 transition-colors hover:border-petrol-600"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-semibold leading-snug text-ink">{card.name}</p>
          <p className="part-number mt-0.5 break-words text-2xs text-ink-muted">
            {card.partNumber} · {card.confirmedTransactions} confirmed orders
          </p>
        </div>
        <Badge
          tone={card.confidence === "high" ? "verified" : card.confidence === "low" ? "amber" : "info"}
          size="sm"
          className="shrink-0"
        >
          {card.confidence} conf.
        </Badge>
      </div>
      <dl
        className={`mt-2.5 grid gap-x-3 gap-y-2 border-t border-line-soft pt-2 text-xs ${
          compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4"
        }`}
      >
        <div className="min-w-0">
          <dt className="spec-label truncate">Est. reorder</dt>
          <dd className={`mt-0.5 font-medium ${overdue ? "text-signal" : "text-ink"}`}>
            {card.predictedReorderDate
              ? overdue
                ? "Due now"
                : formatDate(card.predictedReorderDate)
              : "—"}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="spec-label truncate">30d demand</dt>
          <dd className="mt-0.5 font-mono font-semibold text-ink">{card.predictedDemandForHorizon} u</dd>
        </div>
        <div className="min-w-0">
          <dt className="spec-label truncate">Order range</dt>
          <dd className="mt-0.5 font-mono text-ink-secondary">
            {card.minQty}–{card.maxQty} u
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="spec-label truncate">Est. spend</dt>
          <dd className="mt-0.5 truncate font-mono font-semibold text-ink">
            {formatMoney(card.estimatedExpenditure)}
          </dd>
        </div>
      </dl>
    </Link>
  );
}

function RequestResultCard({ card, role }) {
  const href = role === "supplier" ? "/supplier/requests" : "/factory/requests";
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-3 rounded-md border border-line bg-paper-elevated px-3 py-2.5 transition-colors hover:border-petrol-600"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="part-number text-2xs font-semibold text-petrol-700">{card.requestId}</span>
          <RequestStatusBadge status={card.status} />
        </div>
        <p className="mt-1 truncate text-xs font-semibold text-ink">{card.partName}</p>
      </div>
      <span className="shrink-0 font-mono text-xs text-ink-secondary">Qty {card.quantity}</span>
    </Link>
  );
}

function TransactionResultCard({ card, role }) {
  const href = role === "supplier" ? "/supplier/transactions" : "/factory/transactions";
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-3 rounded-md border border-line bg-paper-elevated px-3 py-2.5 transition-colors hover:border-petrol-600"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="part-number text-2xs font-semibold text-petrol-700">{card.transactionId}</span>
          <TransactionStatusBadge status={card.status} />
        </div>
        <p className="mt-1 truncate text-xs font-semibold text-ink">{card.partName}</p>
      </div>
      <div className="shrink-0 text-right">
        <p className="font-mono text-xs font-semibold text-ink">{formatMoney(card.totalAmount)}</p>
        <p className="text-2xs text-ink-muted">Qty {card.quantity}</p>
      </div>
    </Link>
  );
}

function StructuredCardsSection({ cards, role, compact }) {
  if (!cards || cards.length === 0) return null;

  const partCards = cards.filter((c) => c.kind === "part");
  const supplierCards = cards.filter((c) => c.kind === "supplier");
  const riskCards = cards.filter((c) => c.kind === "stockout_risk");
  const forecastCards = cards.filter((c) => c.kind === "forecast");
  const requestCards = cards.filter((c) => c.kind === "request");
  const transactionCards = cards.filter((c) => c.kind === "transaction");
  const twoColClass = compact ? "grid grid-cols-1 gap-2" : "grid grid-cols-1 gap-2 sm:grid-cols-2";

  return (
    <div className="min-w-0 space-y-3">
      {riskCards.length > 0 ? (
        <div className="min-w-0 space-y-1.5">
          <p className="flex items-center gap-1.5 font-mono text-2xs font-semibold uppercase tracking-[0.07em] text-signal-strong">
            <AlertTriangle size={12} aria-hidden="true" />
            Stockout Risks ({riskCards.length})
          </p>
          <div className={twoColClass}>
            {riskCards.map((card, i) => (
              <StockoutRiskCard key={`risk-${card.sparePartId || i}`} card={card} />
            ))}
          </div>
        </div>
      ) : null}

      {forecastCards.length > 0 ? (
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 font-mono text-2xs font-semibold uppercase tracking-[0.07em] text-petrol-700">
              <TrendingUp size={12} aria-hidden="true" />
              Upcoming Demand Estimates ({forecastCards.length})
            </p>
            <span className="inline-flex items-center gap-1 rounded-xs border border-steel-line bg-steel-soft px-1.5 py-0.5 text-[10px] font-medium text-steel">
              <Info size={10} aria-hidden="true" />
              AI Estimate · Not guaranteed
            </span>
          </div>
          <div className="grid min-w-0 grid-cols-1 gap-2">
            {forecastCards.map((card, i) => (
              <ForecastResultCard key={`fc-${card.sparePartId || i}`} card={card} role={role} compact={compact} />
            ))}
          </div>
        </div>
      ) : null}

      {partCards.length > 0 ? (
        <div className={twoColClass}>
          {partCards.map((card, i) => (
            <PartResultCard key={`part-${card.partId}-${i}`} card={card} role={role} />
          ))}
        </div>
      ) : null}

      {supplierCards.length > 0 ? (
        <div className={twoColClass}>
          {supplierCards.map((card, i) => (
            <SupplierResultCard key={`sup-${card.supplierId}-${i}`} card={card} />
          ))}
        </div>
      ) : null}

      {requestCards.length > 0 ? (
        <div className="min-w-0 space-y-1.5">
          <p className="flex items-center gap-1.5 font-mono text-2xs font-semibold uppercase tracking-[0.07em] text-petrol-700">
            <ClipboardList size={12} aria-hidden="true" />
            Pending Requests ({requestCards.length})
          </p>
          <div className={twoColClass}>
            {requestCards.map((card, i) => (
              <RequestResultCard key={`req-${card._id || i}`} card={card} role={role} />
            ))}
          </div>
        </div>
      ) : null}

      {transactionCards.length > 0 ? (
        <div className="min-w-0 space-y-1.5">
          <p className="flex items-center gap-1.5 font-mono text-2xs font-semibold uppercase tracking-[0.07em] text-petrol-700">
            <ReceiptText size={12} aria-hidden="true" />
            Recent Confirmed Transactions ({transactionCards.length})
          </p>
          <div className={twoColClass}>
            {transactionCards.map((card, i) => (
              <TransactionResultCard key={`txn-${card._id || i}`} card={card} role={role} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ChatWindow({
  initialConversationId,
  initialMessages = [],
  compact = false,
  onConversationChange,
}) {
  const { role } = useAuth();
  const activeRole = role === "supplier" ? "supplier" : "factory";
  const prompts = activeRole === "supplier" ? SUPPLIER_PROMPTS : FACTORY_PROMPTS;
  const [conversationId, setConversationId] = React.useState(initialConversationId);
  const [messages, setMessages] = React.useState(initialMessages);
  const [input, setInput] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState(null);
  const endRef = React.useRef(null);
  const idCounterRef = React.useRef(0);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const sendMessage = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setError(null);
    setInput("");
    idCounterRef.current += 1;
    const userMsg = {
      id: `local-user-${idCounterRef.current}`,
      sender: "user",
      content: trimmed,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setSending(true);
    try {
      const res = await aiService.sendChatMessage({
        message: trimmed,
        conversationId,
      });
      setConversationId(res.conversationId);
      onConversationChange?.(res.conversationId);
      const cards = [
        ...(res.cards.parts || []),
        ...(res.cards.suppliers || []),
        ...(res.cards.stockoutRisks || []),
        ...(res.cards.forecasts || []),
        ...(res.cards.requests || []),
        ...(res.cards.transactions || []),
      ];
      idCounterRef.current += 1;
      setMessages((prev) => [
        ...prev,
        {
          id: `local-ai-${idCounterRef.current}`,
          sender: "assistant",
          content: res.reply,
          intent: res.intent,
          cards: cards.length > 0 ? cards : undefined,
          links: res.links,
          createdAt: res.createdAt,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reach the SpareLink AI Assistant.");
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    if (conversationId) {
      await aiService.deleteChatConversation(conversationId).catch(() => {});
    }
    setConversationId(undefined);
    setMessages([]);
    setError(null);
    onConversationChange?.(undefined);
  };

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-lg border border-line bg-paper-raised ${
        compact ? "h-[30rem]" : "h-[calc(100dvh-14rem)] min-h-[28rem]"
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-line bg-paper px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-sm bg-blueprint text-blueprint-ink">
            <Bot size={15} aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold leading-none text-ink">SpareLink AI Assistant</p>
            <p className="mt-0.5 text-2xs text-ink-muted">
              {activeRole === "factory" ? "Factory" : "Supplier"} scope · verified DB records only
            </p>
          </div>
        </div>
        {messages.length > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClear}
            leftIcon={<Trash2 size={13} aria-hidden="true" />}
          >
            Clear
          </Button>
        ) : null}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto overflow-x-hidden p-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <span className="flex size-11 items-center justify-center rounded-md border border-line bg-paper text-petrol-700">
              <Bot size={22} aria-hidden="true" />
            </span>
            <p className="mt-3 font-display text-xl font-bold text-ink">
              Ask about parts, suppliers, history or forecasts
            </p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-ink-muted">
              Answers are grounded in your authenticated MongoDB records. Predictions are always
              labelled as estimates.
            </p>
            <div className="mt-5 flex max-w-md flex-wrap justify-center gap-2">
              {prompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="rounded-sm border border-line bg-paper-elevated px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-petrol-600 hover:text-petrol-800"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.sender === "user";
            const intentLabel = msg.intent ? INTENT_LABELS[msg.intent] || msg.intent : null;
            return (
              <div key={msg.id} className={`flex gap-2.5 ${isUser ? "justify-end" : "justify-start"}`}>
                {!isUser ? (
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-blueprint text-blueprint-ink">
                    <Bot size={14} aria-hidden="true" />
                  </span>
                ) : null}
                <div className={`min-w-0 flex-1 space-y-2.5 ${isUser ? "flex max-w-[82%] flex-col items-end" : compact ? "max-w-[calc(100%-2.5rem)]" : "max-w-[88%]"}`}>
                  <div
                    className={`min-w-0 max-w-full overflow-hidden rounded-md px-3.5 py-2.5 ${
                      isUser
                        ? "bg-petrol-700 text-paper-raised"
                        : "border border-line bg-paper-elevated text-ink shadow-card"
                    }`}
                  >
                    <ChatMessageBody content={msg.content} inverted={isUser} />
                    {intentLabel && !isUser ? (
                      <div className="mt-2.5 border-t border-line-soft pt-2">
                        <Badge tone="neutral" size="sm">
                          {intentLabel}
                        </Badge>
                      </div>
                    ) : null}
                  </div>

                  {!isUser ? <StructuredCardsSection cards={msg.cards} role={activeRole} compact={compact} /> : null}

                  {msg.links && msg.links.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {msg.links.map((link) => (
                        <Link
                          key={link.href}
                          href={link.href}
                          className="inline-flex items-center gap-1 rounded-xs border border-petrol-200 bg-petrol-50 px-2.5 py-1 text-xs font-medium text-petrol-800 hover:bg-petrol-100"
                        >
                          {link.label}
                          <ArrowUpRight size={12} aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
                {isUser ? (
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-sm border border-line bg-paper text-ink-muted">
                    <User size={14} aria-hidden="true" />
                  </span>
                ) : null}
              </div>
            );
          })
        )}

        {sending ? (
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <Loader2 size={14} className="animate-spin-slow text-petrol-600" aria-hidden="true" />
            Checking authorised SpareLink records…
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="rounded-sm border border-danger-line bg-danger-soft px-3 py-2 text-xs text-danger">
            {error}
          </p>
        ) : null}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="flex gap-2 border-t border-line bg-paper p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about parts, suppliers, history or demand…"
          aria-label="Message SpareLink AI Assistant"
          className={fieldControlClass()}
        />
        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={!input.trim() || sending}
          leftIcon={<Send size={14} aria-hidden="true" />}
        >
          Send
        </Button>
      </form>
    </div>
  );
}
