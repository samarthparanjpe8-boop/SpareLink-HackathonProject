import * as React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  /** Omit on the current page (last item). */
  href?: string;
}

export function Breadcrumbs({ items, className }: { items: readonly BreadcrumbItem[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={cn("min-w-0", className)}>
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-ink-muted">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="inline-flex min-w-0 items-center gap-1.5">
              {index > 0 ? <ChevronRight size={12} aria-hidden="true" className="shrink-0 text-ink-faint" /> : null}
              {item.href && !last ? (
                <Link
                  href={item.href}
                  className="rounded-xs underline-offset-4 transition-colors hover:text-ink hover:underline"
                >
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className={cn("truncate", last && "font-medium text-ink")}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export interface PageIntroProps {
  title: string;
  description?: React.ReactNode;
  /** Small line above the title (usually breadcrumbs or a mono count). */
  above?: React.ReactNode;
  /** Actions aligned to the right on desktop. */
  actions?: React.ReactNode;
}

/** Shared header band for inner public pages (industries, suppliers, parts). */
export function PageIntro({ title, description, above, actions }: PageIntroProps) {
  return (
    <div className="border-b border-line bg-paper-raised">
      <div className="mx-auto max-w-shell px-4 pb-8 pt-6 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 max-w-2xl">
            {above ? <div className="mb-3">{above}</div> : null}
            <h1 className="text-display-sm text-ink sm:text-display-md">{title}</h1>
            {description ? <p className="mt-3 max-w-xl text-md text-ink-secondary">{description}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      </div>
    </div>
  );
}
