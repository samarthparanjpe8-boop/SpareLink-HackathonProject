import * as React from "react";
import { AddFundsView } from "@/components/sparebucks/AddFundsView";

export default function SupplierSpareBucksAddFundsPage() {
    return (
        <React.Suspense fallback={<div className="h-64" />}>
            <AddFundsView role="supplier" />
        </React.Suspense>
    );
}
