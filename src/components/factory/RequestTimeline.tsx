"use client";

import * as React from "react";
import { Ban, Check, CircleX, Clock } from "lucide-react";

import { RequestStatusBadge } from "@/components/common/Badge";
import { REQUEST_STATUS_META } from "@/constants/requestStatuses";
import { formatDateTime } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { RequestStatus, RequestView, StatusHistoryEntry } from "@/types";

const HAPPY_PATH: readonly RequestStatus[] = ["pending", "quoted", "accepted", "processing", "completed"];

export interface RequestTimelineProps {
  request: RequestView;
  className?: string;
}

function actorLabelFor(entry: StatusHistoryEntry, request: RequestView): string {
  if (entry.changedBy === request.factoryId.userId) return request.factoryId.companyName;
  if (entry.changedBy === request.supplierId.userId) return request.supplierId.businessName;
  return "SpareLink";
}

/**
 * Displays the procurement request lifecycle (section 7.4): a horizontal
 * milestone track from Pending -> Completed (or Rejected/Cancelled terminal
 * state) followed by the chronological `statusHistory` audit log.
 */
export function RequestTimeline({ request, className }: RequestTimelineProps) {
  const isTerminalNegative = request.status === "rejected" || request.status === "cancelled";

  // Determine highest reached milestone along the happy path from statusHistory + current status.
  const reachedSet = React.useMemo(() => {
    const set = new Set<RequestStatus>();
    set.add(request.status);
    for (const item of request.statusHistory ?? []) {
      set.add(item.status);
    }
    return set;
  }, [request.status, request.statusHistory]);

  const currentIdx = HAPPY_PATH.indexOf(request.status);
  const history = [...(request.statusHistory ?? [])].sort(
    (a, b) => new Date(a.changedAt).getTime() - new Date(b.changedAt).getTime(),
  );

  return (
    <div className={cn("space-y-5", className)}>
      {/* Milestone stepper */}
      <div className="rounded-md border border-line bg-paper p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft pb-3">
          <span className="spec-label">Lifecycle progress</span>
          <RequestStatusBadge status={request.status} />
        </div>

        <ol className="mt-3.5 grid gap-2 sm:grid-cols-5">
          {HAPPY_PATH.map((step, index) => {
            const meta = REQUEST_STATUS_META[step];
            const isCurrent = request.status === step;
            const passed =
              !isTerminalNegative && currentIdx >= 0
                ? index <= currentIdx
                : reachedSet.has(step);

            return (
              <li
                key={step}
                className={cn(
                  "flex items-center gap-2 rounded-sm border px-2.5 py-2 text-xs sm:flex-col sm:items-start sm:gap-1",
                  isCurrent
                    ? "border-petrol-600 bg-petrol-50 text-petrol-900"
                    : passed
                      ? "border-verified-line bg-verified-soft/60 text-verified"
                      : "border-line-soft bg-paper-raised text-ink-faint",
                )}
              >
                <span className="flex items-center gap-1.5 font-mono text-2xs font-semibold uppercase tracking-[0.06em]">
                  {passed ? <Check size={12} aria-hidden="true" /> : <Clock size={12} aria-hidden="true" />}
                  {meta.label}
                </span>
              </li>
            );
          })}
        </ol>

        {isTerminalNegative ? (
          <div
            className={cn(
              "mt-3 flex items-start gap-2.5 rounded-sm border px-3 py-2.5 text-xs",
              request.status === "rejected"
                ? "border-danger-line bg-danger-soft text-danger"
                : "border-line-strong bg-paper-sunk text-ink-secondary",
            )}
          >
            {request.status === "rejected" ? (
              <CircleX size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
            ) : (
              <Ban size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="font-semibold">
                {request.status === "rejected" ? "Request rejected by supplier" : "Request cancelled by factory"}
              </p>
              {request.rejectionReason ? (
                <p className="mt-0.5 leading-relaxed">{request.rejectionReason}</p>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {/* Chronological audit log */}
      <div>
        <p className="spec-label mb-2.5">Status history ({history.length})</p>
        {history.length === 0 ? (
          <p className="text-xs text-ink-muted">No status events recorded yet.</p>
        ) : (
          <ol className="relative space-y-3 border-l border-line-strong pl-4">
            {history.map((entry, idx) => (
              <li key={`${entry.status}-${entry.changedAt}-${idx}`} className="relative">
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute -left-[1.3125rem] top-1.5 size-2.5 rounded-pill border-2 border-paper-elevated",
                    idx === history.length - 1 ? "bg-petrol-600" : "bg-line-strong",
                  )}
                />
                <div className="rounded-md border border-line-soft bg-paper-raised px-3.5 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <RequestStatusBadge status={entry.status} />
                      <span className="text-xs font-medium text-ink-secondary">
                        {actorLabelFor(entry, request)}
                      </span>
                    </div>
                    <time className="font-mono text-2xs text-ink-muted">
                      {formatDateTime(entry.changedAt)}
                    </time>
                  </div>
                  {entry.note ? (
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{entry.note}</p>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
