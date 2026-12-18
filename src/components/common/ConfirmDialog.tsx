"use client";

import * as React from "react";
import { AlertDialog } from "radix-ui";
import { AlertTriangle, CircleHelp, X } from "lucide-react";

import { cn } from "@/lib/utils";

import { Button } from "./Button";

export type ConfirmDialogTone = "default" | "danger";

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Extra detail rendered between the copy and the actions (optional). */
  children?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmDialogTone;
  /**
   * Runs when the user confirms. While the returned promise is pending the
   * confirm button spins and the dialog stays open. Resolve to close; reject
   * to keep the dialog open (surface the error with a toast).
   */
  onConfirm: () => void | Promise<void>;
  /** Close automatically after `onConfirm` resolves. Default true. */
  closeOnConfirm?: boolean;
  className?: string;
}

/**
 * Blocking confirmation built on Radix AlertDialog. Use for destructive or
 * irreversible actions (delete listing, cancel accepted request, discard
 * unsaved changes). For forms that need input, use Modal instead.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  onConfirm,
  closeOnConfirm = true,
  className,
}: ConfirmDialogProps) {
  const [pending, setPending] = React.useState(false);
  const destructive = tone === "danger";

  const handleOpenChange = (next: boolean) => {
    if (!next && pending) return;
    onOpenChange(next);
  };

  const handleConfirm = async (event: React.MouseEvent<HTMLButtonElement>) => {
    // Keep Radix from closing immediately so pending and failure states stay visible.
    event.preventDefault();
    if (pending) return;
    setPending(true);
    try {
      await onConfirm();
      if (closeOnConfirm) onOpenChange(false);
    } catch {
      // The caller surfaces the failure (toast / inline message). Stay open.
    } finally {
      setPending(false);
    }
  };

  return (
    <AlertDialog.Root open={open} onOpenChange={handleOpenChange}>
      <AlertDialog.Portal>
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <AlertDialog.Overlay className="absolute inset-0 bg-ink/55 data-[state=open]:animate-fade-in" />
          <AlertDialog.Content
            className={cn(
              "relative z-10 w-full max-h-[90dvh] overflow-y-auto rounded-t-lg border border-line-strong bg-paper-elevated shadow-dialog outline-none data-[state=open]:animate-scale-in sm:max-w-md sm:rounded-lg",
              className,
            )}
          >
            <div className="flex items-start gap-4 px-5 pb-5 pt-5 sm:px-6 sm:pt-6">
              <div
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-sm border",
                  destructive
                    ? "border-danger-line bg-danger-soft text-danger"
                    : "border-petrol-200 bg-petrol-50 text-petrol-700",
                )}
                aria-hidden="true"
              >
                {destructive ? <AlertTriangle size={18} /> : <CircleHelp size={18} />}
              </div>

              <div className="min-w-0 flex-1">
                <p className={cn("spec-label", destructive ? "text-danger" : "text-petrol-700")}>
                  {destructive ? "Destructive action" : "Confirm action"}
                </p>
                <AlertDialog.Title className="mt-1 font-display text-2xl font-bold leading-tight text-ink">
                  {title}
                </AlertDialog.Title>
                {description ? (
                  <AlertDialog.Description className="mt-2 text-sm text-ink-secondary">
                    {description}
                  </AlertDialog.Description>
                ) : null}
                {children ? <div className="mt-3 text-sm text-ink-secondary">{children}</div> : null}
              </div>

              <AlertDialog.Cancel asChild>
                <button
                  type="button"
                  aria-label="Close dialog"
                  disabled={pending}
                  className="-mr-1.5 -mt-1 inline-flex size-8 shrink-0 items-center justify-center rounded-sm border border-transparent text-ink-muted transition-colors hover:border-line hover:bg-paper-sunk hover:text-ink disabled:pointer-events-none disabled:opacity-50"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </AlertDialog.Cancel>
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-line bg-paper px-5 py-3.5 sm:flex-row sm:justify-end sm:px-6">
              <AlertDialog.Cancel asChild>
                <Button variant="secondary" disabled={pending}>
                  {cancelLabel}
                </Button>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <Button variant={destructive ? "danger" : "primary"} loading={pending} onClick={handleConfirm}>
                  {confirmLabel}
                </Button>
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </div>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
