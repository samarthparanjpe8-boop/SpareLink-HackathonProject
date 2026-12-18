import * as React from "react";

import { Skeleton } from "@/components/common/SkeletonLoader";

/**
 * Static fallback shown inside <Suspense> while a URL-driven public view
 * hydrates. Mirrors the inner-page header plus a card grid.
 */
export function PublicPageFallback({ cards = 6 }: { cards?: number }) {
  return (
    <div aria-busy="true" aria-live="polite">
      <div className="border-b border-line bg-paper-raised">
        <div className="mx-auto max-w-shell px-4 pb-8 pt-8 sm:px-6 lg:px-8 lg:pb-10 lg:pt-10">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-4 h-9 w-64 max-w-full" />
          <Skeleton className="mt-4 h-4 w-full max-w-md" />
          <Skeleton className="mt-2 h-4 w-56 max-w-full" />
        </div>
      </div>
      <div className="mx-auto max-w-shell px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: cards }).map((_, index) => (
            <div key={index} className="rounded-md border border-line bg-paper-raised p-4">
              <Skeleton className="h-24 w-full" rounded="sm" />
              <Skeleton className="mt-4 h-4 w-3/4" />
              <Skeleton className="mt-2 h-3 w-1/2" />
              <Skeleton className="mt-5 h-3 w-full" />
              <Skeleton className="mt-2 h-3 w-5/6" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
