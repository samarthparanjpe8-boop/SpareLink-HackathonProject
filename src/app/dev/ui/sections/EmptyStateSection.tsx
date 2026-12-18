"use client";

import { Bookmark, SearchX, WifiOff } from "lucide-react";

import { Button, EmptyState, useToast } from "@/components/common";

import { Panel, Section } from "../bench-ui";

export function EmptyStateSection() {
  const { toast } = useToast();

  const demo = (label: string) =>
    toast({
      tone: "info",
      title: label,
      description: "Bench placeholder action — wire real handlers on the page.",
      duration: 3000,
    });

  return (
    <Section
      id="empty-state"
      index="08"
      title="EmptyState"
      summary="Left-aligned · blueprint tile · one clear next step"
    >
      <Panel title="Three common situations" note="Every data view needs one instead of a blank region">
        <div className="grid gap-4 lg:grid-cols-2">
          <EmptyState
            eyebrow="No matches"
            title="No parts match these filters"
            description="Nothing in the catalogue matches every active filter. Widen the price range or clear the condition filter to see more listings."
            icon={SearchX}
            action={
              <Button size="sm" onClick={() => demo("Clear filters")}>
                Clear filters
              </Button>
            }
            secondaryAction={
              <Button size="sm" variant="ghost" onClick={() => demo("Adjust industries")}>
                Adjust industries
              </Button>
            }
          />

          <EmptyState
            tone="error"
            eyebrow="Could not load"
            title="Supplier listings are unavailable"
            description="The directory did not respond. Your filters are preserved — retry when the connection is back."
            icon={WifiOff}
            action={
              <Button size="sm" variant="secondary" onClick={() => demo("Retry loading")}>
                Retry
              </Button>
            }
          />

          <div className="rounded-md border border-line bg-paper-sunk/40 p-3.5 lg:col-span-2">
            <p className="spec-label mb-3">Small · inside a compact panel or card</p>
            <div className="max-w-xl">
              <EmptyState
                size="sm"
                eyebrow="Saved suppliers"
                title="No saved suppliers yet"
                description="Bookmark suppliers from the directory to compare them side by side later."
                icon={Bookmark}
                action={
                  <Button size="sm" variant="secondary" onClick={() => demo("Browse suppliers")}>
                    Browse suppliers
                  </Button>
                }
              />
            </div>
          </div>
        </div>

        <p className="mt-4 border-t border-line-soft pt-3 text-xs leading-relaxed text-ink-muted">
          The copy states what is empty and what to do next. Use{" "}
          <span className="part-number text-ink-secondary">tone=&quot;error&quot;</span> for failed loads (with
          retry) and the default blueprint tile for genuine zero-result states. Headlines stay left-aligned so
          the panel reads like a note clipped to the page, not a poster.
        </p>
      </Panel>
    </Section>
  );
}
