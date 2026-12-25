import * as React from "react";
import { AddFundsView } from "@/components/sparebucks/AddFundsView";

export default function FactorySpareBucksAddFundsPage() {
    return (
        <React.Suspense fallback={<div className="h-64" />}>
            <AddFundsView role="factory" />
        </React.Suspense>
    );
}
