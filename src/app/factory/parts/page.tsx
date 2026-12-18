import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/common/SkeletonLoader";
import { FindSparePartsPage } from "@/components/factory/FindSparePartsPage";

export const metadata: Metadata = {
  title: "Find Spare Parts",
};

function PartsFallback() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="border-b border-line pb-5">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="mt-2 h-8 w-56" />
      </div>
      <Skeleton className="h-16 w-full" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-72 w-full" />
        ))}
      </div>
    </div>
  );
}

export default function FactoryPartsRoutePage() {
  return (
    <Suspense fallback={<PartsFallback />}>
      <FindSparePartsPage />
    </Suspense>
  );
}
