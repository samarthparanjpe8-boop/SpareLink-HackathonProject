import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/common/SkeletonLoader";
import { FactoryTransactionsPage } from "@/components/factory/FactoryTransactionsPage";

export const metadata: Metadata = {
  title: "Transaction History",
};

function TransactionsFallback() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="border-b border-line pb-5">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="mt-2 h-8 w-52" />
      </div>
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-72 w-full" />
    </div>
  );
}

export default function FactoryTransactionsRoutePage() {
  return (
    <Suspense fallback={<TransactionsFallback />}>
      <FactoryTransactionsPage />
    </Suspense>
  );
}
