import * as React from "react";
import { SpareBucksTransactionDetailView } from "@/components/sparebucks/SpareBucksTransactionDetailView";

export default function SupplierSpareBucksTransactionDetailPage() {
    return (
        <React.Suspense fallback={<div className="h-64" />}>
            <SpareBucksTransactionDetailView role="supplier" />
        </React.Suspense>
    );
}
