import * as React from "react";

import { cn } from "@/lib/utils";

export type BrandLogoVariant = "ink" | "light";
export type BrandLogoSize = "sm" | "md" | "lg";

const MARK_SIZES: Record<BrandLogoSize, string> = {
  sm: "size-7",
  md: "size-8",
  lg: "size-10",
};

const WORDMARK_SIZES: Record<BrandLogoSize, string> = {
  sm: "text-lg",
  md: "text-xl",
  lg: "text-2xl",
};

export interface BrandMarkProps {
  variant?: BrandLogoVariant;
  className?: string;
}

/**
 * SpareLink mark — a bearing ring with crosshair ticks and a single signal dot,
 * echoing the favicon. "ink" sits on paper; "light" sits on blueprint surfaces.
 */
export function BrandMark({ variant = "ink", className }: BrandMarkProps) {
  const tile = variant === "light" ? "#f2eee4" : "#0b4446";
  const glyph = variant === "light" ? "#0b4446" : "#f2eee4";
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={cn("shrink-0", className)}>
      <rect width="32" height="32" rx="4" fill={tile} />
      <circle cx="16" cy="16" r="8.5" stroke={glyph} strokeWidth="2" />
      <circle cx="16" cy="16" r="3.2" fill={glyph} />
      <path d="M16 3.5v5M16 23.5v5M3.5 16h5M23.5 16h5" stroke={glyph} strokeWidth="1.6" />
      <circle cx="25.5" cy="6.5" r="2.2" fill="#c9420b" />
    </svg>
  );
}

export interface BrandLogoProps {
  variant?: BrandLogoVariant;
  size?: BrandLogoSize;
  className?: string;
  markClassName?: string;
  wordmarkClassName?: string;
}

/** Brand mark + "SpareLink" wordmark. Presentational — wrap in a Link at call sites. */
export function BrandLogo({
  variant = "ink",
  size = "md",
  className,
  markClassName,
  wordmarkClassName,
}: BrandLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark variant={variant} className={cn(MARK_SIZES[size], markClassName)} />
      <span
        className={cn(
          "font-display font-bold leading-none tracking-[0.01em]",
          WORDMARK_SIZES[size],
          variant === "light" ? "text-paper-raised" : "text-ink",
          wordmarkClassName,
        )}
      >
        SpareLink
      </span>
    </span>
  );
}
