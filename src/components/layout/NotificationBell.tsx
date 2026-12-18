"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Popover } from "radix-ui";
import {
  Bell,
  BellOff,
  CircleCheck,
  CircleX,
  FileText,
  Inbox,
  RefreshCcw,
  RefreshCw,
  Sparkles,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/common/Button";
import { FACTORY_ROUTES, SUPPLIER_ROUTES } from "@/constants/routes";
import { formatRelativeTime } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { useNotifications } from "@/providers/NotificationProvider";
import type { Notification, NotificationType } from "@/types";

interface NotificationMeta {
  icon: LucideIcon;
  label: string;
  tone: string;
}

const TYPE_META: Record<NotificationType, NotificationMeta> = {
  request_new: { icon: Inbox, label: "New request", tone: "border-steel-line bg-steel-soft text-steel" },
  request_quoted: { icon: FileText, label: "Quotation", tone: "border-petrol-200 bg-petrol-50 text-petrol-700" },
  request_accepted: { icon: CircleCheck, label: "Accepted", tone: "border-verified-line bg-verified-soft text-verified" },
  request_rejected: { icon: CircleX, label: "Rejected", tone: "border-danger-line bg-danger-soft text-danger" },
  request_status: { icon: RefreshCcw, label: "Status update", tone: "border-line-strong bg-paper-sunk text-ink-secondary" },
  ai_alert: { icon: Sparkles, label: "AI reorder alert", tone: "border-amber-line bg-amber-soft text-amber-ink" },
};

const FALLBACK_META: NotificationMeta = {
  icon: Bell,
  label: "Update",
  tone: "border-line-strong bg-paper-sunk text-ink-secondary",
};

function metaFor(type: NotificationType): NotificationMeta {
  return TYPE_META[type] ?? FALLBACK_META;
}

/**
 * Topbar notification bell (section 19). Shows the unread count, opens a
 * popover listing the latest notifications, and marks items read individually
 * or all at once. Live polling and focus refresh live in NotificationProvider.
 */
export function NotificationBell({ className }: { className?: string }) {
  const router = useRouter();
  const { role } = useAuth();
  const {
    notifications,
    unreadCount,
    isLoading,
    isRefreshing,
    isMarkingAll,
    isDemo,
    error,
    pendingIds,
    refresh,
    markRead,
    markAllRead,
  } = useNotifications();
  const [open, setOpen] = React.useState(false);

  const badgeText = unreadCount > 9 ? "9+" : String(unreadCount);
  const requestsHref = role === "supplier" ? SUPPLIER_ROUTES.requests : FACTORY_ROUTES.requests;

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next && !isDemo && !isLoading) void refresh();
  };

  const handleSelect = (item: Notification) => {
    if (!item.isRead) void markRead(item._id);
    if (item.link) {
      setOpen(false);
      router.push(item.link);
    }
  };

  const hasItems = notifications.length > 0;

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
          className={cn(
            "relative inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-transparent text-ink-secondary transition-colors hover:border-line hover:bg-paper-sunk hover:text-ink data-[state=open]:border-line-strong data-[state=open]:bg-paper-elevated",
            className,
          )}
        >
          <Bell size={18} strokeWidth={1.9} aria-hidden="true" />
          {unreadCount > 0 ? (
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -top-0.5 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-pill bg-signal px-1 font-mono text-[0.625rem] font-semibold leading-none text-white ring-2 ring-paper"
            >
              {badgeText}
            </span>
          ) : null}
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={10}
          collisionPadding={12}
          className="z-50 w-[22.5rem] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-lg border border-line-strong bg-paper-elevated shadow-dialog outline-none data-[state=open]:animate-scale-in"
        >
          <header className="flex items-start justify-between gap-3 border-b border-line bg-paper-raised px-4 py-3">
            <div className="min-w-0">
              <Popover.Title className="font-display text-xl font-bold leading-none text-ink">
                Notifications
              </Popover.Title>
              <Popover.Description className="spec-label mt-1.5 block">
                {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
              </Popover.Description>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={() => void refresh()}
                disabled={isRefreshing || isLoading || isDemo}
                aria-label="Refresh notifications"
                className="inline-flex size-8 items-center justify-center rounded-sm text-ink-muted transition-colors hover:bg-paper-sunk hover:text-ink disabled:pointer-events-none disabled:opacity-40"
              >
                <RefreshCw size={14} aria-hidden="true" className={cn(isRefreshing && "animate-spin-slow")} />
              </button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void markAllRead()}
                loading={isMarkingAll}
                disabled={isDemo || isLoading || unreadCount === 0 || !hasItems}
                className="-mr-1 h-7 px-2 text-xs"
              >
                Mark all read
              </Button>
            </div>
          </header>

          {isDemo ? (
            <div className="px-4 py-6">
              <div className="flex items-start gap-3 rounded-md border border-dashed border-line-strong bg-paper px-3.5 py-3">
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-sm border border-line bg-paper-elevated text-ink-faint"
                >
                  <BellOff size={15} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">Demo session</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                    Notifications come from the live API. Sign in with a real account to receive
                    request, quotation and alert updates here.
                  </p>
                </div>
              </div>
            </div>
          ) : isLoading ? (
            <div className="space-y-3 px-4 py-4" role="status" aria-label="Loading notifications">
              {[0, 1, 2].map((row) => (
                <div key={row} className="flex items-start gap-3">
                  <span className="size-7 shrink-0 animate-skeleton rounded-sm bg-paper-sunk" />
                  <span className="min-w-0 flex-1 space-y-1.5">
                    <span className="block h-3 w-2/3 animate-skeleton rounded-xs bg-paper-sunk" />
                    <span className="block h-2.5 w-full animate-skeleton rounded-xs bg-paper-sunk" />
                  </span>
                </div>
              ))}
            </div>
          ) : error && !hasItems ? (
            <div className="px-4 py-5" role="alert">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-sm border border-danger-line bg-danger-soft text-danger"
                >
                  <TriangleAlert size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">Couldn&rsquo;t load notifications</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{error}</p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-3"
                    loading={isRefreshing}
                    onClick={() => void refresh()}
                    leftIcon={<RefreshCw size={13} aria-hidden="true" />}
                  >
                    Try again
                  </Button>
                </div>
              </div>
            </div>
          ) : !hasItems ? (
            <div className="px-4 py-7 text-center">
              <span
                aria-hidden="true"
                className="mx-auto flex size-10 items-center justify-center rounded-sm border border-line bg-paper text-ink-faint"
              >
                <BellOff size={18} />
              </span>
              <p className="mt-2.5 text-sm font-semibold text-ink">No notifications yet</p>
              <p className="mx-auto mt-1 max-w-[17rem] text-xs leading-relaxed text-ink-muted">
                Updates about new requests, quotations and transaction milestones will appear here.
              </p>
            </div>
          ) : (
            <>
              {error ? (
                <div
                  role="alert"
                  className="flex items-center justify-between gap-3 border-b border-danger-line bg-danger-soft px-4 py-2 text-xs text-danger"
                >
                  <span className="min-w-0 truncate">{error}</span>
                  <button
                    type="button"
                    onClick={() => void refresh()}
                    className="shrink-0 font-semibold underline underline-offset-2 hover:text-danger-strong"
                  >
                    Retry
                  </button>
                </div>
              ) : null}
              <ul className="max-h-[22rem] divide-y divide-line-soft overflow-y-auto">
                {notifications.map((item) => {
                  const meta = metaFor(item.type);
                  const Icon = meta.icon;
                  const pending = pendingIds.has(item._id);
                  return (
                    <li key={item._id}>
                      <button
                        type="button"
                        onClick={() => handleSelect(item)}
                        disabled={pending}
                        className={cn(
                          "group flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-paper-sunk disabled:cursor-progress disabled:opacity-70",
                          !item.isRead && "bg-petrol-50/60",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-sm border",
                            meta.tone,
                          )}
                        >
                          <Icon size={14} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-2">
                            <span
                              className={cn(
                                "text-sm leading-snug text-ink",
                                item.isRead ? "font-medium" : "font-semibold",
                              )}
                            >
                              {item.title}
                            </span>
                            {!item.isRead ? (
                              <span
                                aria-hidden="true"
                                className="mt-1.5 size-1.5 shrink-0 rounded-pill bg-signal"
                              />
                            ) : null}
                          </span>
                          <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-ink-muted">
                            {item.message}
                          </span>
                          <span className="mt-1.5 flex items-center gap-2">
                            <span className="spec-label">{meta.label}</span>
                            <span aria-hidden="true" className="text-ink-faint">
                              ·
                            </span>
                            <span className="text-2xs font-medium text-ink-faint">
                              {formatRelativeTime(item.createdAt)}
                            </span>
                            {!item.isRead ? <span className="sr-only">Unread</span> : null}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          <footer className="flex items-center justify-between gap-3 border-t border-line bg-paper px-4 py-2.5">
            <span className="spec-label">
              {isDemo ? "Local demo session" : "Refreshes every 30 seconds"}
            </span>
            {role === "factory" || role === "supplier" ? (
              <Link
                href={requestsHref}
                onClick={() => setOpen(false)}
                className="font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-petrol-700 underline-offset-4 transition-colors hover:text-petrol-900 hover:underline"
              >
                {role === "supplier" ? "Open incoming requests" : "Open my requests"}
              </Link>
            ) : null}
          </footer>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
