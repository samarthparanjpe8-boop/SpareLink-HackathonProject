import * as React from "react";

import { SectionHeader } from "./SectionHeader";

const STEPS: readonly {
  index: string;
  title: string;
  body: string;
  details: readonly string[];
}[] = [
  {
    index: "01",
    title: "Select Industry & Machinery",
    body: "Choose your vertical and the machines on your floor. The catalogue narrows to parts that fit your line instead of a generic list of bearings and belts.",
    details: ["10 industry verticals", "Machinery tags per industry", "Component category chips"],
  },
  {
    index: "02",
    title: "Discover Verified Specialised Suppliers",
    body: "Compare OEMs, authorised dealers, industrial distributors, repair shops and custom manufacturers by verification, brands, categories and location.",
    details: ["8 supplier classifications", "Verification status on every card", "Filter by industry, category, brand, city"],
  },
  {
    index: "03",
    title: "Procure & Predict Future Demand",
    body: "Raise a tracked request, follow every status change, and let confirmed transaction history drive reorder recommendations when enough history exists.",
    details: ["Pending → quoted → accepted → processing → completed", "Confirmed transactions feed analytics", "AI estimates only after 3 confirmed transactions"],
  },
];

/** Landing section 5: the three-step SpareLink workflow. */
export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="scroll-mt-20 border-b border-line bg-paper-sunk"
    >
      <div className="mx-auto max-w-shell px-4 py-14 sm:px-6 lg:px-8 lg:py-18">
        <SectionHeader
          title={<span id="how-it-works-heading">How SpareLink works</span>}
          description="One workflow from identifying the part to predicting when it will be needed again."
        />

        <ol className="mt-10 grid gap-0 border-t-2 border-ink md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li
              key={step.index}
              className={
                index > 0
                  ? "border-t border-line-strong pt-6 md:border-l md:border-t-0 md:pl-6 md:pt-0 lg:pl-8"
                  : "pt-6 md:pr-6 md:pt-0 lg:pr-8"
              }
            >
              <div className="flex items-baseline gap-3 pt-5 md:pt-5">
                <span className="font-mono text-sm font-semibold tracking-[0.08em] text-petrol-700">
                  {step.index}
                </span>
                <span aria-hidden="true" className="h-px flex-1 bg-line-strong" />
              </div>
              <h3 className="mt-3 font-display text-2xl font-bold leading-tight text-ink">
                {step.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">{step.body}</p>
              <ul className="mt-4 space-y-1.5 border-t border-line pt-3.5">
                {step.details.map((detail) => (
                  <li key={detail} className="flex items-start gap-2 text-xs leading-relaxed text-ink-secondary">
                    <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-[1px] bg-petrol-600" />
                    <span>{detail}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
