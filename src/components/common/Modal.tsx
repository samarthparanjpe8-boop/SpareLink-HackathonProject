"use client";

import * as React from "react";
import { Dialog } from "radix-ui";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

export type ModalSize = "sm" | "md" | "lg" | "xl";

const SIZE_CLASSES: Record<ModalSize, string> = {
  sm: "sm:max-w-sm",
  md: "sm:max-w-lg",
  lg: "sm:max-w-2xl",
  xl: "sm:max-w-4xl",
};

export interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Optional element that opens the modal (rendered through Radix Trigger). */
  trigger?: React.ReactNode;
  /** Overline label above the title. */
  eyebrow?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  size?: ModalSize;
  hideCloseButton?: boolean;
  /** Classes applied to the dialog panel. */
  className?: string;
  /** Classes applied to the scrolling body region. */
  bodyClassName?: string;
}

/**
 * Accessible dialog built on Radix Dialog. Becomes a bottom sheet below the
 * sm breakpoint and a centred panel above it. Fully controlled: pass `open`
 * and `onOpenChange`; content is unmounted when closed.
 */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  trigger,
  eyebrow = "SpareLink",
  children,
  footer,
  size = "md",
  hideCloseButton = false,
  className,
  bodyClassName,
}: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger ? <Dialog.Trigger asChild>{trigger}</Dialog.Trigger> : null}
      <Dialog.Portal>
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <Dialog.Overlay className="absolute inset-0 bg-ink/55 data-[state=open]:animate-fade-in" />
          <Dialog.Content
            className={cn(
              "relative z-10 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-lg border border-line-strong bg-paper-elevated shadow-dialog outline-none data-[state=open]:animate-scale-in sm:rounded-lg",
              SIZE_CLASSES[size],
              className,
            )}
          >
            <header className="flex shrink-0 items-start justify-between gap-4 border-b border-line bg-paper-raised px-5 py-4 sm:px-6">
              <div className="min-w-0">
                {eyebrow ? <p className="spec-label text-petrol-700">{eyebrow}</p> : null}
                <Dialog.Title className="mt-1 font-display text-2xl font-bold leading-tight text-ink">
                  {title}
                </Dialog.Title>
                {description ? (
                  <Dialog.Description className="mt-1.5 max-w-prose text-sm text-ink-muted">
                    {description}
                  </Dialog.Description>
                ) : null}
              </div>
              {hideCloseButton ? null : (
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Close dialog"
                    className="-mr-1.5 -mt-1 inline-flex size-8 shrink-0 items-center justify-center rounded-sm border border-transparent text-ink-muted transition-colors hover:border-line hover:bg-paper-sunk hover:text-ink active:bg-paper-deep"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </Dialog.Close>
              )}
            </header>

            {children !== undefined && children !== null ? (
              <div className={cn("min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6", bodyClassName)}>
                {children}
              </div>
            ) : null}

            {footer ? (
              <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line bg-paper px-5 py-3.5 sm:px-6">
                {footer}
              </footer>
            ) : null}
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
