"use client";

import * as React from "react";
import { Slot } from "radix-ui";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon-sm" | "icon" | "icon-lg";

export interface ButtonProps extends React.ComponentPropsWithoutRef<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner, blocks clicks and sets aria-busy. */
  loading?: boolean;
  /** Optional replacement label while loading (e.g. "Sending…"). */
  loadingText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  /** Render the single child element (e.g. a Next.js Link) with button styling. */
  asChild?: boolean;
}

const BASE =
  "relative inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-md font-sans font-semibold leading-none tracking-[0.01em] transition-[background-color,border-color,color,transform,opacity] duration-150 ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petrol-600 active:translate-y-px disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-50 disabled:saturate-50 aria-disabled:pointer-events-none aria-disabled:opacity-50";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "border border-petrol-700 bg-petrol-600 text-paper-raised shadow-[inset_0_1px_0_rgb(255_255_255/0.14)] hover:border-petrol-800 hover:bg-petrol-700 active:border-petrol-900 active:bg-petrol-800",
  secondary:
    "border border-line-strong bg-paper-raised text-ink shadow-card hover:border-ink hover:bg-paper-elevated active:border-ink active:bg-paper-sunk",
  ghost:
    "border border-transparent bg-transparent text-ink-secondary hover:border-line-soft hover:bg-paper-sunk hover:text-ink active:bg-paper-deep",
  danger:
    "border border-danger bg-danger text-paper-raised shadow-[inset_0_1px_0_rgb(255_255_255/0.12)] hover:border-danger-strong hover:bg-danger-strong active:border-danger-strong active:bg-danger-strong",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 px-2.5 text-xs",
  md: "h-9 px-3.5 text-sm",
  lg: "h-11 px-5 text-base",
  "icon-sm": "size-8 p-0",
  icon: "size-9 p-0",
  "icon-lg": "size-11 p-0",
};

const ICON_ONLY_SIZES: ReadonlySet<ButtonSize> = new Set(["icon-sm", "icon", "icon-lg"]);

/**
 * Primary action control. Four deliberate variants (petrol primary, paper
 * secondary, quiet ghost, destructive danger), three text sizes and three
 * square icon sizes. Supports `asChild` for links and routing components.
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    loadingText,
    leftIcon,
    rightIcon,
    fullWidth = false,
    asChild = false,
    className,
    children,
    disabled,
    type,
    ...rest
  },
  ref,
) {
  const iconOnly = ICON_ONLY_SIZES.has(size);
  const classes = cn(
    BASE,
    VARIANTS[variant],
    SIZES[size],
    fullWidth && "w-full",
    loading && "cursor-progress",
    className,
  );

  if (asChild) {
    return (
      <Slot.Root ref={ref} className={classes} {...rest}>
        {children}
      </Slot.Root>
    );
  }

  const spinnerSize = size === "sm" || size === "icon-sm" ? 12 : size === "lg" || size === "icon-lg" ? 18 : 14;
  const content = loading && loadingText ? loadingText : children;

  return (
    <button
      ref={ref}
      type={type ?? "button"}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <Loader2 size={spinnerSize} className="animate-spin-slow" aria-hidden="true" />
      ) : iconOnly ? null : (
        leftIcon
      )}
      {iconOnly ? (
        content
      ) : (
        <span className="inline-flex items-center gap-1.5 leading-none">{content}</span>
      )}
      {!loading && !iconOnly && rightIcon ? rightIcon : null}
    </button>
  );
});
