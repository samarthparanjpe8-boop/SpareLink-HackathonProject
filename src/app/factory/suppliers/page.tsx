import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/common/SkeletonLoader";
import { FactorySuppliersPage } from "@/components/factory/FactorySuppliersPage";

export const metadata: Metadata = {
  title: "Suppliers",
};

function SuppliersFallback() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="border-b border-line pb-5">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="mt-2 h-8 w-44" />
      </div>
      <Skeleton className="h-24 w-full" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-56 w-full" />
        ))}
      </div>
    </div>
  );
}

export default function FactorySuppliersRoutePage() {
  return (
    <Suspense fallback={<SuppliersFallback />}>
      <FactorySuppliersPage />
    </Suspense>
  );
}
