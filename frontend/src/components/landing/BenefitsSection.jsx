import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Factory, Store } from "lucide-react";
import { Button } from "@/components/common/Button";
import { AUTH_ROUTES } from "@/constants/routes";
const FACTORY_BENEFITS = [
    "Industry-scoped search by part name, part number, brand, specs and machinery model",
    "Discover specialised and nearby suppliers using geospatial radius filtering",
    "Full procurement request lifecycle with quotations, status history and transaction ledger",
    "Reorder recommendations grounded in confirmed orders with explicit uncertainty ranges",
];
const SUPPLIER_BENEFITS = [
    "Classify your business across 8 supplier types, multiple industries, brands and services",
    "Manage SKUs, stock thresholds, pricing, images and technical specifications in one place",
    "Receive structured incoming requests and convert accepted orders into confirmed sales",
    "Track slow-moving inventory, stockout alerts and industry-wise demand signals",
];
export function BenefitsSection() {
    return (<section aria-labelledby="benefits-heading" className="border-b border-line bg-paper-raised">
      <div className="mx-auto max-w-shell px-4 py-14 sm:px-6 lg:px-8 lg:py-18">
        <h2 id="benefits-heading" className="sr-only">
          Built for factories and industrial suppliers
        </h2>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col rounded-lg border border-line bg-paper p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-sm bg-blueprint text-blueprint-ink">
                <Factory size={19} aria-hidden="true"/>
              </span>
              <div>
                <p className="spec-label text-petrol-700">For factories &amp; plants</p>
                <h3 className="font-display text-2xl font-bold leading-tight text-ink">
                  Source faster, reduce unplanned stoppages
                </h3>
              </div>
            </div>
            <ul className="mt-6 space-y-3">
              {FACTORY_BENEFITS.map((item) => (<li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-secondary">
                  <CheckCircle2 size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-verified"/>
                  <span>{item}</span>
                </li>))}
            </ul>
            <div className="mt-auto pt-7">
              <Button asChild variant="primary" size="md">
                <Link href={AUTH_ROUTES.registerFactory}>
                  Register your factory
                  <ArrowRight size={15} aria-hidden="true"/>
                </Link>
              </Button>
            </div>
          </div>

          <div className="flex flex-col rounded-lg border border-line bg-paper p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-sm border border-line-strong bg-paper-elevated text-petrol-700">
                <Store size={19} aria-hidden="true"/>
              </span>
              <div>
                <p className="spec-label text-petrol-700">For suppliers &amp; OEMs</p>
                <h3 className="font-display text-2xl font-bold leading-tight text-ink">
                  Reach buyers who match your specialisation
                </h3>
              </div>
            </div>
            <ul className="mt-6 space-y-3">
              {SUPPLIER_BENEFITS.map((item) => (<li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-secondary">
                  <CheckCircle2 size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-verified"/>
                  <span>{item}</span>
                </li>))}
            </ul>
            <div className="mt-auto pt-7">
              <Button asChild variant="secondary" size="md">
                <Link href={AUTH_ROUTES.registerSupplier}>
                  Register as a supplier
                  <ArrowRight size={15} aria-hidden="true"/>
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>);
}
