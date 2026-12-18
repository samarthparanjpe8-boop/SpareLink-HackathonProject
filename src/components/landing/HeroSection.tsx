import * as React from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";

import { Button } from "@/components/common/Button";
import { AUTH_ROUTES, PUBLIC_ROUTES } from "@/constants/routes";

import { HeroSearch } from "./HeroSearch";

const HERO_FACTS: readonly { value: string; label: string }[] = [
  { value: "10", label: "Industry verticals with their own taxonomy" },
  { value: "8", label: "Supplier classifications, from OEM to repair" },
  { value: "3", label: "Confirmed transactions required before a forecast" },
];

/**
 * Landing hero (section 5.1, item 2) with the working part lookup (item 3)
 * and its realistic sample result preview in place of a stock photograph.
 */
export function HeroSection() {
  return (
    <section aria-labelledby="hero-heading" className="relative overflow-hidden border-b border-line">
      <div
        aria-hidden="true"
        className="blueprint-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_90%)]"
      />
      <div className="relative mx-auto grid max-w-shell gap-10 px-4 pb-12 pt-10 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:pb-16 lg:pt-14">
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="inline-flex w-fit items-center gap-2 rounded-xs border border-line bg-paper-raised px-2.5 py-1 text-xs font-medium text-ink-secondary">
            <ShieldCheck size={14} aria-hidden="true" className="text-verified" />
            Verified supplier network for Indian industry
          </p>
          <h1
            id="hero-heading"
            className="mt-5 text-display-md text-ink sm:text-display-lg xl:text-display-xl xl:leading-[4.25rem]"
          >
            Industrial Procurement, <span className="text-petrol-700">Powered by Intelligence.</span>
          </h1>
          <p className="mt-5 max-w-xl text-md text-ink-secondary sm:text-lg sm:leading-relaxed">
            Discover specialised suppliers, source critical spare parts and predict your future
            procurement needs with AI.
          </p>
          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <Button asChild variant="primary" size="lg">
              <Link href={PUBLIC_ROUTES.industries}>
                Find Spare Parts
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link href={AUTH_ROUTES.registerSupplier}>Join as Supplier</Link>
            </Button>
          </div>

          <dl className="mt-9 grid max-w-xl grid-cols-1 gap-0 border-t border-line-strong sm:grid-cols-3">
            {HERO_FACTS.map((fact, index) => (
              <div
                key={fact.label}
                className={
                  index > 0
                    ? "flex flex-col-reverse border-t border-line pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-3.5"
                    : "flex flex-col-reverse pt-3 sm:pr-4 sm:pt-3.5"
                }
              >
                <dt className="mt-1.5 text-xs leading-snug text-ink-muted">{fact.label}</dt>
                <dd className="font-display text-3xl font-bold leading-none text-ink">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div id="catalogue-search" className="scroll-mt-24 lg:col-span-6">
          <HeroSearch />
        </div>
      </div>
    </section>
  );
}
