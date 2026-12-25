"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, Landmark, PlusCircle, ReceiptText, Wallet } from "lucide-react";
import { FACTORY_ROUTES, SUPPLIER_ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

export function SpareBucksSubNav({ role }) {
    const pathname = usePathname();
    const isSupplier = role === "supplier";

    const tabs = isSupplier
        ? [
              { label: "Wallet Overview", href: SUPPLIER_ROUTES.sparebucks, icon: Wallet, exact: true },
              { label: "Add Funds", href: SUPPLIER_ROUTES.sparebucksAddFunds, icon: PlusCircle },
              { label: "Transactions", href: SUPPLIER_ROUTES.sparebucksTransactions, icon: ReceiptText },
              { label: "Dealer Settlements", href: SUPPLIER_ROUTES.sparebucksDealer, icon: ArrowLeftRight },
              { label: "Bank Accounts", href: SUPPLIER_ROUTES.sparebucksBankAccounts, icon: Landmark },
          ]
        : [
              { label: "Wallet Overview", href: FACTORY_ROUTES.sparebucks, icon: Wallet, exact: true },
              { label: "Add Funds", href: FACTORY_ROUTES.sparebucksAddFunds, icon: PlusCircle },
              { label: "Transactions", href: FACTORY_ROUTES.sparebucksTransactions, icon: ReceiptText },
          ];

    return (
        <nav aria-label="SpareBucks navigation" className="mb-6 overflow-x-auto border-b border-line">
            <ul className="flex min-w-max items-center gap-1">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const active = tab.exact
                        ? pathname === tab.href
                        : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
                    return (
                        <li key={tab.href}>
                            <Link
                                href={tab.href}
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                    "inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors",
                                    active
                                        ? "border-petrol-600 text-petrol-700"
                                        : "border-transparent text-ink-muted hover:border-line-strong hover:text-ink"
                                )}
                            >
                                <Icon size={15} aria-hidden="true" />
                                <span>{tab.label}</span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
