"use client";

import * as React from "react";
import { Toast } from "radix-ui";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

export type ToastTone = "info" | "success" | "warning" | "error" | "urgent";

export interface ToastActionOptions {
  label: string;
  onClick: () => void;
  /** Screen-reader alternative describing the action in context. */
  altText?: string;
}

export interface ToastOptions {
  title: string;
  description?: React.ReactNode;
  /** Visual tone; defaults to "info". */
  tone?: ToastTone;
  /** Auto-dismiss delay in ms. Tone-specific sensible default when omitted. */
  duration?: number;
  /** Optional single action (e.g. "View request", "Retry"). */
  action?: ToastActionOptions;
  /** Reuse an id to replace an existing toast in place. */
  id?: string;
}

export interface ToastRecord extends Required<Pick<ToastOptions, "title" | "tone" | "duration">> {
  id: string;
  description?: React.ReactNode;
  action?: ToastActionOptions;
}

export interface ToastContextValue {
  /** Queue a toast. Returns its id so it can be dismissed programmatically. */
  toast: (options: ToastOptions) => string;
  /** Dismiss a toast immediately. */
  dismiss: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

const TONE_META: Record<
  ToastTone,
  { label: string; edge: string; text: string; defaultDuration: number }
> = {
  info: {
    label: "Notice",
    edge: "border-l-steel",
    text: "text-steel",
    defaultDuration: 5000,
  },
  success: {
    label: "Confirmed",
    edge: "border-l-verified",
    text: "text-verified",
    defaultDuration: 5000,
  },
  warning: {
    label: "Attention",
    edge: "border-l-amber-ink",
    text: "text-amber-ink",
    defaultDuration: 7000,
  },
  error: {
    label: "Failed",
    edge: "border-l-danger",
    text: "text-danger",
    defaultDuration: 8000,
  },
  urgent: {
    label: "Urgent",
    edge: "border-l-signal",
    text: "text-signal-strong",
    defaultDuration: 9000,
  },
};

/**
 * In-app toast queue on Radix Toast. Mount once near the root (already wired
 * in `src/app/layout.tsx`) and call `useToast().toast({...})` anywhere below.
 *
 *   const { toast } = useToast();
 *   toast({ title: "Request sent", description: "Supplier notified.", tone: "success" });
 *   toast({ title: "Rate limited", description: "Try again in a minute.", tone: "warning" });
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastRecord[]>([]);
  const counter = React.useRef(0);

  const dismiss = React.useCallback((id: string) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = React.useCallback((options: ToastOptions): string => {
    const tone = options.tone ?? "info";
    const id = options.id ?? `toast-${++counter.current}-${Date.now()}`;
    const record: ToastRecord = {
      id,
      title: options.title,
      description: options.description,
      tone,
      duration: options.duration ?? TONE_META[tone].defaultDuration,
      action: options.action,
    };
    setToasts((current) => {
      const existing = current.findIndex((item) => item.id === id);
      if (existing >= 0) {
        const next = [...current];
        next[existing] = record;
        return next;
      }
      // Newest first at the bottom of the stack; cap at four visible toasts.
      return [...current, record].slice(-4);
    });
    return id;
  }, []);

  const value = React.useMemo<ToastContextValue>(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      <Toast.Provider swipeDirection="right" duration={5000}>
        {children}
        <Toast.Viewport className="fixed bottom-0 right-0 z-[100] flex w-full max-w-[26rem] flex-col gap-2 p-4 outline-none sm:bottom-2 sm:right-2">
          {toasts.map((item) => {
            const meta = TONE_META[item.tone];
            return (
              <Toast.Root
                key={item.id}
                open
                duration={item.duration}
                onOpenChange={(open) => {
                  if (!open) dismiss(item.id);
                }}
                className={cn(
                  "pointer-events-auto relative flex w-full items-start gap-3 rounded-md border border-l-[3px] border-line-strong bg-paper-elevated p-4 pr-10 shadow-dialog data-[state=open]:animate-fade-up data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)] data-[swipe=move]:transition-none data-[swipe=end]:animate-none data-[swipe=end]:translate-x-[100%] data-[swipe=end]:opacity-0 data-[swipe=cancel]:translate-x-0 data-[swipe=cancel]:transition-transform",
                  meta.edge,
                )}
              >
                <div className="min-w-0 flex-1">
                  <p className={cn("spec-label", meta.text)}>{meta.label}</p>
                  <Toast.Title className="mt-0.5 text-sm font-semibold leading-snug text-ink">
                    {item.title}
                  </Toast.Title>
                  {item.description ? (
                    <Toast.Description className="mt-1 break-words text-sm leading-relaxed text-ink-muted">
                      {item.description}
                    </Toast.Description>
                  ) : null}
                  {item.action ? (
                    <Toast.Action
                      altText={item.action.altText ?? item.action.label}
                      asChild
                      onClick={() => {
                        item.action?.onClick();
                        dismiss(item.id);
                      }}
                    >
                      <button
                        type="button"
                        className="mt-2.5 inline-flex items-center rounded-xs border-b border-petrol-600 pb-0.5 font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-petrol-700 transition-colors hover:text-petrol-900"
                      >
                        {item.action.label}
                      </button>
                    </Toast.Action>
                  ) : null}
                </div>
                <Toast.Close asChild>
                  <button
                    type="button"
                    aria-label="Dismiss notification"
                    className="absolute right-2.5 top-2.5 inline-flex size-6 items-center justify-center rounded-sm text-ink-faint transition-colors hover:bg-paper-sunk hover:text-ink"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </Toast.Close>
              </Toast.Root>
            );
          })}
        </Toast.Viewport>
      </Toast.Provider>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = React.useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used inside <ToastProvider> (mounted in src/app/layout.tsx).");
  }
  return context;
}
