import * as React from "react";
import { SpareBucksDashboardView } from "@/components/sparebucks/SpareBucksDashboardView";

export default function FactorySpareBucksPage() {
    return (
        <React.Suspense fallback={<div className="h-64" />}>
            <SpareBucksDashboardView role="factory" />
        </React.Suspense>
    );
}
