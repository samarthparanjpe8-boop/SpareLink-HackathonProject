"use client";

import * as React from "react";
import { Send } from "lucide-react";

import {
  Button,
  ConditionBadge,
  Modal,
  SupplierTypeBadge,
  VerificationBadge,
  useToast,
  type ModalSize,
} from "@/components/common";

import { MODAL_SPECS } from "../bench-data";
import { Panel, Section } from "../bench-ui";

const SIZE_OPTIONS: readonly { size: ModalSize; label: string; width: string }[] = [
  { size: "sm", label: "Small", width: "384 px" },
  { size: "md", label: "Medium", width: "512 px" },
  { size: "lg", label: "Large", width: "672 px" },
  { size: "xl", label: "Extra large", width: "896 px" },
];

const BEHAVIOUR = [
  ["Controlled", "open + onOpenChange; content unmounts on close."],
  ["Responsive", "Bottom sheet below 640 px, centred panel above."],
  ["Accessible", "Radix Dialog traps focus, closes on Escape and restores the trigger."],
] as const;

export function ModalSection() {
  const { toast } = useToast();
  const [size, setSize] = React.useState<ModalSize | null>(null);

  const close = () => setSize(null);

  return (
    <Section id="modal" index="04" title="Modal" summary="Radix Dialog · bottom sheet <640px · focus trapped">
      <Panel title="Sizes & behaviour" note="Every size shares one header / body / footer skeleton">
        <div className="flex flex-wrap gap-2">
          {SIZE_OPTIONS.map((option) => (
            <Button key={option.size} variant="secondary" onClick={() => setSize(option.size)}>
              {option.label}
              <span className="part-number text-2xs font-normal text-ink-muted">{option.width}</span>
            </Button>
          ))}
        </div>

        <dl className="mt-5 grid gap-px overflow-hidden rounded-sm border border-line bg-line md:grid-cols-3">
          {BEHAVIOUR.map(([term, detail]) => (
            <div key={term} className="bg-paper-raised px-3.5 py-3">
              <dt className="spec-label">{term}</dt>
              <dd className="mt-1 text-xs leading-relaxed text-ink-secondary">{detail}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <Modal
        open={size !== null}
        onOpenChange={(open) => {
          if (!open) close();
        }}
        size={size ?? "md"}
        eyebrow="Factory · Request preview"
        title="Request Part — 6205-2RS"
        description="Deep Groove Ball Bearing · SKF · Supplied by Vidarbha Bearing & Power Transmission, Nagpur."
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button
              leftIcon={<Send size={14} aria-hidden="true" />}
              onClick={() => {
                close();
                toast({
                  tone: "success",
                  title: "Request sent (demo)",
                  description: "REQ-2026-000142 was queued for Vidarbha Bearing & Power Transmission.",
                });
              }}
            >
              Send request
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <ConditionBadge condition="new" />
            <SupplierTypeBadge type="authorised_dealer" compact />
            <VerificationBadge status="verified" />
            <span className="part-number text-xs text-ink-muted">SKF 6205-2RS</span>
          </div>

          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-line bg-line sm:grid-cols-4">
            {MODAL_SPECS.map((spec) => (
              <div key={spec.label} className="bg-paper-raised px-3 py-2.5">
                <dt className="spec-label">{spec.label}</dt>
                <dd className="part-number mt-1 text-sm font-medium text-ink">{spec.value}</dd>
              </div>
            ))}
          </dl>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-sm border border-line bg-paper px-3.5 py-3">
              <p className="spec-label">Quantity</p>
              <p className="part-number mt-1 text-sm text-ink">10 units · MOQ 1</p>
            </div>
            <div className="rounded-sm border border-line bg-paper px-3.5 py-3">
              <p className="spec-label">Indicative total</p>
              <p className="part-number mt-1 text-sm text-ink">₹12,400</p>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-ink-secondary">
            Required for Line 2 bearing housing overhaul. Deliver to Gate 3, unloading bay B before 4 pm.
            The supplier can accept directly or respond with a quotation.
          </p>

          {size === "lg" || size === "xl" ? (
            <div className="rounded-sm border border-line bg-paper px-4 py-3">
              <p className="spec-label">Wider body region</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                Large and extra-large panels keep the same header and footer while the body scrolls inside a
                90dvh cap — sized for specification sheets and request histories.
              </p>
            </div>
          ) : null}
        </div>
      </Modal>
    </Section>
  );
}
