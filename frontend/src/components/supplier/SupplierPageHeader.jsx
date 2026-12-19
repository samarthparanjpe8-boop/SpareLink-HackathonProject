"use client";
import * as React from "react";
import { Badge } from "@/components/common/Badge";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
export function SupplierPageHeader({ eyebrow = "Supplier workspace", title, description, actions, className, }) {
    const { isDemo } = useAuth();
    return (<header className={cn("border-b border-line pb-5", className)}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="spec-label text-petrol-700">{eyebrow}</p>
            {isDemo ? (<Badge tone="info" size="sm" mono={false}>
                Local demo data
              </Badge>) : null}
          </div>
          <h1 className="mt-1.5 font-display text-display-sm font-bold leading-none text-ink">{title}</h1>
          {description ? (<p className="mt-2.5 max-w-prose text-sm leading-relaxed text-ink-muted">{description}</p>) : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>);
}
