import * as React from "react";
import { SpareBucksTransactionsView } from "@/components/sparebucks/SpareBucksTransactionsView";

export default function FactorySpareBucksTransactionsPage() {
    return (
        <React.Suspense fallback={<div className="h-64" />}>
            <SpareBucksTransactionsView role="factory" />
        </React.Suspense>
    );
}
