"use client";

import * as React from "react";
import { TriangleAlert } from "lucide-react";

import { Button, ErrorBoundary } from "@/components/common";

import { Panel, Section } from "../bench-ui";

const SAFE_SPECS = [
  ["Dynamic load rating", "14.0 kN"],
  ["Reference speed", "15,000 rpm"],
  ["Operating temperature", "−30 °C to +120 °C"],
] as const;

function SpecificationWidget({ shouldCrash }: { shouldCrash: boolean }) {
  if (shouldCrash) {
    throw new Error("Simulated render failure while rendering PartSpecificationsPanel.");
  }
  return (
    <div className="rounded-md border border-line bg-paper-raised p-4">
      <p className="spec-label text-verified">Panel healthy</p>
      <p className="mt-1 text-sm font-medium text-ink">Part specifications · SKF 6205-2RS</p>
      <dl className="mt-3 grid gap-px overflow-hidden rounded-sm border border-line bg-line sm:grid-cols-3">
        {SAFE_SPECS.map(([term, value]) => (
          <div key={term} className="bg-paper-raised px-3 py-2.5">
            <dt className="spec-label">{term}</dt>
            <dd className="part-number mt-1 text-xs text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function ErrorBoundarySection() {
  const [shouldCrash, setShouldCrash] = React.useState(false);

  return (
    <Section
      id="error-boundary"
      index="09"
      title="ErrorBoundary"
      summary="Class boundary · fault-report fallback · reset or reload"
    >
      <Panel title="Isolated failure, isolated recovery" note="Wrap route outlets and risky widgets">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-prose text-sm leading-relaxed text-ink-secondary">
            Trigger a render error inside the isolated widget below. The boundary catches it, keeps the rest
            of the bench working, and offers a recovery path.{" "}
            <span className="part-number text-xs text-ink-muted">Try again</span> clears the crashing state
            through <span className="part-number text-xs text-ink-muted">onReset</span>.
          </p>
          {!shouldCrash ? (
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<TriangleAlert size={14} aria-hidden="true" />}
              onClick={() => setShouldCrash(true)}
            >
              Trigger render error
            </Button>
          ) : null}
        </div>

        <ErrorBoundary
          title="Part specifications panel failed."
          description="The catalogue remains usable. Retry the panel; if it fails again, reload the page."
          onReset={() => setShouldCrash(false)}
        >
          <SpecificationWidget shouldCrash={shouldCrash} />
        </ErrorBoundary>

        <p className="mt-4 border-t border-line-soft pt-3 text-xs leading-relaxed text-ink-muted">
          The default fallback is a fault report: what failed, what still works, recovery actions, and the
          error name and message in monospace. Use{" "}
          <span className="part-number text-ink-secondary">resetKeys</span> to reset automatically when a
          filter or route parameter changes while the boundary is in its error state.
        </p>
      </Panel>
    </Section>
  );
}
