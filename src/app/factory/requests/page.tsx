import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/common/SkeletonLoader";
import { MyRequestsPage } from "@/components/factory/MyRequestsPage";

export const metadata: Metadata = {
  title: "My Requests",
};

function RequestsFallback() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="border-b border-line pb-5">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="mt-2 h-8 w-44" />
      </div>
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-72 w-full" />
    </div>
  );
}

export default function FactoryRequestsRoutePage() {
  return (
    <Suspense fallback={<RequestsFallback />}>
      <MyRequestsPage />
    </Suspense>
  );
}
