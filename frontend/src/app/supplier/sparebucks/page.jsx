import * as React from "react";
import { SpareBucksDashboardView } from "@/components/sparebucks/SpareBucksDashboardView";

export default function SupplierSpareBucksPage() {
    return (
        <React.Suspense fallback={<div className="h-64" />}>
            <SpareBucksDashboardView role="supplier" />
        </React.Suspense>
    );
}
