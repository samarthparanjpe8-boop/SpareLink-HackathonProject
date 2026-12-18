"use client";

import * as React from "react";

import { Badge } from "@/components/common/Badge";
import { industryShortName } from "@/constants/industries";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { useIndustry } from "@/providers/IndustryProvider";

export interface FactoryPageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  /** Shows the active industry scope badge beside the eyebrow. Default true. */
  showIndustryScope?: boolean;
  actions?: React.ReactNode;
  className?: string;
}

/**
 * Shared header band for all /factory/* workspace pages. Matches the
 * hairline-ruled engineering catalogue aesthetic and displays the active
 * industry scope from IndustryProvider.
 */
export function FactoryPageHeader({
  eyebrow = "Factory workspace",
  title,
  description,
  showIndustryScope = true,
  actions,
  className,
}: FactoryPageHeaderProps) {
  const { isDemo } = useAuth();
  const { activeIndustry, allIndustriesLabel } = useIndustry();

  return (
    <header className={cn("border-b border-line pb-5", className)}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="spec-label text-petrol-700">{eyebrow}</p>
            {showIndustryScope ? (
              <Badge tone={activeIndustry ? "primary" : "neutral"} size="sm" mono={false}>
                {activeIndustry ? `Scope: ${industryShortName(activeIndustry)}` : allIndustriesLabel}
              </Badge>
            ) : null}
            {isDemo ? (
              <Badge tone="info" size="sm" mono={false}>
                Local demo data
              </Badge>
            ) : null}
          </div>
          <h1 className="mt-1.5 font-display text-display-sm font-bold leading-none text-ink">{title}</h1>
          {description ? (
            <p className="mt-2.5 max-w-prose text-sm leading-relaxed text-ink-muted">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}
