import * as React from "react";
import { DealerTransactionsView } from "@/components/sparebucks/DealerTransactionsView";

export default function SupplierDealerSettlementsPage() {
    return (
        <React.Suspense fallback={<div className="h-64" />}>
            <DealerTransactionsView />
        </React.Suspense>
    );
}
