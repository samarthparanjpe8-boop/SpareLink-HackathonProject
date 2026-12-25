import * as React from "react";
import { BankAccountsView } from "@/components/sparebucks/BankAccountsView";

export default function SupplierBankAccountsPage() {
    return (
        <React.Suspense fallback={<div className="h-64" />}>
            <BankAccountsView />
        </React.Suspense>
    );
}
