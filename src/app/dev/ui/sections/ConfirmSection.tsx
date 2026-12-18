"use client";

import * as React from "react";
import { Trash2 } from "lucide-react";

import { Button, ConfirmDialog, useToast } from "@/components/common";

import { Panel, Section, wait } from "../bench-ui";

type ConfirmDemo = "default" | "danger";

const DEFAULT_COPY = {
  title: "Accept this quotation?",
  description:
    "This confirms the order for 10 units at ₹12,400 and creates one confirmed transaction record. The supplier is notified immediately.",
  confirmLabel: "Accept quotation",
  cancelLabel: "Keep reviewing",
};

const DANGER_COPY = {
  title: "Delete this listing?",
  description:
    "Bearing 6205-2RS will be removed from your inventory preview. Requests and transactions that already reference it are kept.",
  confirmLabel: "Delete listing",
  cancelLabel: "Keep listing",
};

export function ConfirmSection() {
  const { toast } = useToast();
  const [demo, setDemo] = React.useState<ConfirmDemo | null>(null);
  const destructive = demo === "danger";
  const copy = destructive ? DANGER_COPY : DEFAULT_COPY;

  const handleConfirm = async () => {
    // Simulates a server round-trip so the pending spinner and lock are visible.
    await wait(900);
    if (destructive) {
      toast({
        tone: "success",
        title: "Listing deleted (demo)",
        description: "SKF 6205-2RS was removed from the inventory preview.",
      });
    } else {
      toast({
        tone: "success",
        title: "Quotation accepted (demo)",
        description: "TXN-2026-000089 was created for ₹12,400.",
      });
    }
  };

  return (
    <Section
      id="confirm-dialog"
      index="05"
      title="ConfirmDialog"
      summary="Radix AlertDialog · blocking · async-safe"
    >
      <Panel title="Two tones · pending lock" note="Resolve closes · reject stays open">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => setDemo("default")}>
            Confirm · accept quotation
          </Button>
          <Button
            variant="danger"
            leftIcon={<Trash2 size={14} aria-hidden="true" />}
            onClick={() => setDemo("danger")}
          >
            Danger · delete listing
          </Button>
        </div>
        <p className="mt-4 border-t border-line-soft pt-4 text-xs leading-relaxed text-ink-muted">
          Confirm locks both buttons and shows a spinner while{" "}
          <span className="part-number text-ink-secondary">onConfirm</span> is pending (900 ms here). It
          closes when the promise resolves and stays open if it rejects, so the caller can surface the error
          with a toast. Rejecting a request is not a ConfirmDialog — it uses a Modal with a mandatory reason
          field.
        </p>
      </Panel>

      <ConfirmDialog
        open={demo !== null}
        onOpenChange={(open) => {
          if (!open) setDemo(null);
        }}
        tone={destructive ? "danger" : "default"}
        title={copy.title}
        description={copy.description}
        confirmLabel={copy.confirmLabel}
        cancelLabel={copy.cancelLabel}
        onConfirm={handleConfirm}
      >
        {destructive ? (
          <div className="rounded-sm border border-danger-line bg-danger-soft/60 px-3 py-2.5">
            <p className="spec-label text-danger">Listing to remove</p>
            <p className="part-number mt-0.5 text-xs text-ink">SKF 6205-2RS · 142 units on hand</p>
          </div>
        ) : (
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-line bg-line text-xs">
            {[
              ["Quantity", "10 units"],
              ["Unit price", "₹1,240"],
              ["Order value", "₹12,400"],
              ["Supplier", "Vidarbha Bearing"],
            ].map(([term, value]) => (
              <div key={term} className="bg-paper-raised px-3 py-2">
                <dt className="spec-label">{term}</dt>
                <dd className="part-number mt-0.5 text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </ConfirmDialog>
    </Section>
  );
}
