import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Download,
  MoreHorizontal,
  Plus,
  Send,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/common";

import { Panel, Section } from "../bench-ui";

function VariantRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-2 sm:grid-cols-[7rem_1fr] sm:items-center sm:gap-4">
      <span className="spec-label">{label}</span>
      <div className="flex flex-wrap items-center gap-2.5">{children}</div>
    </div>
  );
}

export function ButtonSection() {
  return (
    <Section id="buttons" index="01" title="Button" summary="4 variants · 3 sizes · 3 icon sizes · loading · asChild">
      <div className="grid gap-4">
        <Panel title="Variants" note="One petrol primary. Signal orange is never a button colour.">
          <div className="space-y-4">
            <VariantRow label="Primary">
              <Button leftIcon={<Send size={14} aria-hidden="true" />}>Send request</Button>
              <Button>Request Part</Button>
            </VariantRow>
            <VariantRow label="Secondary">
              <Button variant="secondary" leftIcon={<Download size={14} aria-hidden="true" />}>
                Export CSV
              </Button>
              <Button variant="secondary">View specifications</Button>
            </VariantRow>
            <VariantRow label="Ghost">
              <Button variant="ghost">Skip for now</Button>
              <Button variant="ghost" rightIcon={<ArrowUpRight size={14} aria-hidden="true" />}>
                Compare suppliers
              </Button>
            </VariantRow>
            <VariantRow label="Danger">
              <Button variant="danger" leftIcon={<Trash2 size={14} aria-hidden="true" />}>
                Delete listing
              </Button>
              <Button variant="danger">
                Cancel order
              </Button>
            </VariantRow>
          </div>
        </Panel>

        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Sizes" note="32 / 36 / 44 px high">
            <div className="flex flex-wrap items-center gap-2.5">
              <Button size="sm">Small · Request quote</Button>
              <Button size="md">Medium · Send request</Button>
              <Button size="lg">Large · Submit request</Button>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-line-soft pt-4">
              <Button size="icon-sm" variant="secondary" aria-label="Add specification row">
                <Plus size={14} aria-hidden="true" />
              </Button>
              <Button size="icon" variant="secondary" aria-label="Filter parts">
                <SlidersHorizontal size={16} aria-hidden="true" />
              </Button>
              <Button size="icon-lg" variant="secondary" aria-label="More actions">
                <MoreHorizontal size={18} aria-hidden="true" />
              </Button>
              <Button size="icon" variant="primary" aria-label="Create part listing">
                <Plus size={16} aria-hidden="true" />
              </Button>
              <span className="spec-label ml-1">Icon buttons require aria-label</span>
            </div>
          </Panel>

          <Panel title="States & composition" note="Loading blocks clicks and sets aria-busy">
            <div className="flex flex-wrap items-center gap-2.5">
              <Button loading>Send request</Button>
              <Button loading loadingText="Sending request…" />
              <Button disabled>Send request</Button>
              <Button variant="secondary" disabled>
                Export CSV
              </Button>
              <Button variant="danger" disabled>
                Delete listing
              </Button>
            </div>
            <div className="mt-4 grid gap-2.5 border-t border-line-soft pt-4 sm:grid-cols-2">
              <Button asChild fullWidth>
                <Link href="/industries">
                  Browse industries
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              </Button>
              <Button variant="secondary" asChild fullWidth>
                <Link href="/suppliers">Open supplier directory</Link>
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-ink-muted">
              <span className="part-number text-ink-secondary">asChild</span> merges button styling onto a
              Next.js Link through Radix Slot — no nested interactive elements.
            </p>
          </Panel>
        </div>
      </div>
    </Section>
  );
}
