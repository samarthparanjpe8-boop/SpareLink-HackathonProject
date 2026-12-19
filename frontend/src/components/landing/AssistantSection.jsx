import * as React from "react";
import Link from "next/link";
import { ArrowRight, MessageSquareText, ShieldCheck, Wrench } from "lucide-react";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { SectionHeader } from "./SectionHeader";
const FACTORY_PROMPTS = [
    "I need a 2 HP motor for an agro-processing machine.",
    "What parts have I purchased most frequently?",
    "What spare parts might I need next month?",
    "Find pharmaceutical equipment spare suppliers near my factory.",
];
const SUPPLIER_PROMPTS = [
    "Which spare parts should I restock based on my previous sales?",
    "Show my most requested products.",
    "Which industries generate the most demand?",
    "Show incoming pending requests.",
];
export function AssistantSection() {
    return (<section id="assistant" aria-labelledby="assistant-heading" className="scroll-mt-16 border-b border-line bg-paper">
      <div className="mx-auto max-w-shell px-4 py-14 sm:px-6 lg:px-8 lg:py-18">
        <SectionHeader title={<span id="assistant-heading">SpareLink AI Assistant — grounded in live records.</span>} description="Ask procurement questions inside either workspace. Every product card, supplier match, request status and historical summary is retrieved through authenticated APIs — never invented." action={<Button asChild variant="secondary" size="sm">
              <Link href="/login?from=%2Ffactory%2Fassistant">
                Try in workspace
                <ArrowRight size={14} aria-hidden="true"/>
              </Link>
            </Button>}/>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="rounded-lg border border-line bg-paper-raised p-6 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-petrol-700">
                <Wrench size={14} aria-hidden="true"/>
                Factory assistant
              </span>
              <Badge tone="verified" size="sm" marker>
                Role-scoped
              </Badge>
            </div>
            <h3 className="mt-3 font-display text-2xl font-bold text-ink">
              Search spares, review history and plan reorders.
            </h3>
            <ul className="mt-4 space-y-2">
              {FACTORY_PROMPTS.map((prompt) => (<li key={prompt} className="flex items-start gap-2.5 rounded-sm border border-line-soft bg-paper-elevated px-3.5 py-2.5 text-sm text-ink-secondary">
                  <MessageSquareText size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-petrol-600"/>
                  <span>&ldquo;{prompt}&rdquo;</span>
                </li>))}
            </ul>
          </div>

          <div className="rounded-lg border border-line bg-paper-raised p-6 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-petrol-700">
                <ShieldCheck size={14} aria-hidden="true"/>
                Supplier assistant
              </span>
              <Badge tone="verified" size="sm" marker>
                Data-backed
              </Badge>
            </div>
            <h3 className="mt-3 font-display text-2xl font-bold text-ink">
              Catch stockout risks and spot demand by industry.
            </h3>
            <ul className="mt-4 space-y-2">
              {SUPPLIER_PROMPTS.map((prompt) => (<li key={prompt} className="flex items-start gap-2.5 rounded-sm border border-line-soft bg-paper-elevated px-3.5 py-2.5 text-sm text-ink-secondary">
                  <MessageSquareText size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-petrol-600"/>
                  <span>&ldquo;{prompt}&rdquo;</span>
                </li>))}
            </ul>
          </div>
        </div>
      </div>
    </section>);
}
