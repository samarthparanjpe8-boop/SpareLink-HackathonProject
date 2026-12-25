import * as React from "react";
import { SpareBucksTransactionsView } from "@/components/sparebucks/SpareBucksTransactionsView";

export default function SupplierSpareBucksTransactionsPage() {
    return (
        <React.Suspense fallback={<div className="h-64" />}>
            <SpareBucksTransactionsView role="supplier" />
        </React.Suspense>
    );
}
