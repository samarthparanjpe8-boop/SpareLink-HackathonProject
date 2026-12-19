"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { SupplierPageHeader } from "@/components/supplier/SupplierPageHeader";
import { PUBLIC_ROUTES, SUPPLIER_ROUTES } from "@/constants/routes";
import { resolveIcon } from "@/lib/iconMap";
import { useAuth } from "@/providers/AuthProvider";
export default function SupplierIndustriesPage() {
    const { supplierProfile } = useAuth();
    const served = supplierProfile?.industriesServed ?? [];
    return (<div className="space-y-6">
      <SupplierPageHeader title="Industry Categories" description="Industries, machinery categories and component classifications associated with your supplier profile." actions={<Button asChild variant="secondary" size="sm">
            <Link href={SUPPLIER_ROUTES.profile}>Update served industries</Link>
          </Button>}/>

      <div className="grid gap-4 md:grid-cols-2">
        {served.map((ind) => {
            const Icon = resolveIcon(ind.icon);
            return (<article key={ind._id} className="rounded-md border border-line bg-paper-raised p-5">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-sm border border-line bg-paper text-petrol-700">
                  <Icon size={18} aria-hidden="true"/>
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-xl font-bold text-ink">{ind.name}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">{ind.description}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line-soft pt-3">
                {(ind.componentCategories ?? []).slice(0, 8).map((cat) => (<Badge key={cat} tone="neutral" size="sm" mono={false}>
                    {cat}
                  </Badge>))}
              </div>
              <div className="mt-4">
                <Link href={PUBLIC_ROUTES.industryDetail(ind.slug)} className="inline-flex items-center gap-1 text-xs font-semibold text-petrol-700 hover:underline">
                  Open public industry page <ArrowRight size={12} aria-hidden="true"/>
                </Link>
              </div>
            </article>);
        })}
      </div>

      <section className="rounded-md border border-line bg-paper-raised p-5">
        <h2 className="spec-label text-petrol-700">Your configured component categories</h2>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {(supplierProfile?.componentCategories ?? []).map((cat) => (<Badge key={cat} tone="primary" size="sm" mono={false}>
              {cat}
            </Badge>))}
        </div>
      </section>
    </div>);
}
