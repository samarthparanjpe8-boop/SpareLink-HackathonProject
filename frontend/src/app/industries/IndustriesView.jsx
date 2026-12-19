"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { Breadcrumbs, PageIntro } from "@/components/public/PageIntro";
import { PUBLIC_ROUTES } from "@/constants/routes";
import { resolveIcon } from "@/lib/iconMap";
import { industryService } from "@/services/industry.service";
export function IndustriesView() {
    const [industries, setIndustries] = React.useState([]);
    const [search, setSearch] = React.useState("");
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);
    React.useEffect(() => {
        const controller = new AbortController();
        industryService
            .listIndustries({}, { signal: controller.signal })
            .then((list) => {
            if (controller.signal.aborted)
                return;
            setError(null);
            setIndustries(list);
        })
            .catch((err) => {
            if (controller.signal.aborted)
                return;
            setError(err instanceof Error ? err.message : "Failed to load industries.");
        })
            .finally(() => {
            if (!controller.signal.aborted)
                setLoading(false);
        });
        return () => controller.abort();
    }, []);
    const filtered = React.useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q)
            return industries;
        return industries.filter((ind) => ind.name.toLowerCase().includes(q) ||
            ind.description.toLowerCase().includes(q) ||
            ind.relevantMachinery.some((m) => m.toLowerCase().includes(q)) ||
            ind.componentCategories.some((c) => c.toLowerCase().includes(q)));
    }, [industries, search]);
    return (<main id="main-content" className="min-h-[65dvh] bg-paper">
        <PageIntro above={<Breadcrumbs items={[{ label: "Home", href: PUBLIC_ROUTES.home }, { label: "Industries" }]}/>} title="Industry Verticals" description="Explore SpareLink’s industry-specific machinery classifications, spare-part categories, and specialised suppliers across manufacturing sectors." actions={<div className="relative w-full sm:w-72">
              <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"/>
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search industries, machines, parts…" aria-label="Search industries" className={fieldControlClass({ className: "pl-9" })}/>
            </div>}/>

        <section className="mx-auto max-w-shell px-4 py-10 sm:px-6 lg:px-8">
          {loading ? (<div className="grid gap-4 md:grid-cols-2">
              {Array.from({ length: 6 }).map((_, idx) => (<div key={idx} className="rounded-md border border-line bg-paper-raised p-5">
                  <Skeleton className="h-6 w-48"/>
                  <Skeleton className="mt-3 h-4 w-full"/>
                  <Skeleton className="mt-2 h-4 w-3/4"/>
                </div>))}
            </div>) : error ? (<EmptyState title="Unable to load industries" description={error} action={<Button variant="secondary" size="sm" onClick={() => window.location.reload()}>Reload page</Button>}/>) : filtered.length === 0 ? (<EmptyState title="No matching industries" description={`No industry verticals matched "${search}".`} action={<Button variant="secondary" size="sm" onClick={() => setSearch("")}>Clear search</Button>}/>) : (<div className="grid gap-4 md:grid-cols-2">
              {filtered.map((ind) => {
                const Icon = resolveIcon(ind.icon);
                return (<Link key={ind._id} href={PUBLIC_ROUTES.industryDetail(ind.slug)} className="group flex flex-col rounded-md border border-line bg-paper-raised p-5 shadow-card transition-colors hover:border-petrol-600 hover:bg-paper-elevated">
                    <div className="flex items-start gap-3.5">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-sm border border-line bg-paper text-petrol-700 transition-colors group-hover:border-petrol-600 group-hover:bg-petrol-50">
                        <Icon size={19} aria-hidden="true"/>
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="font-display text-xl font-bold leading-tight text-ink group-hover:text-petrol-800">
                          {ind.name}
                        </h2>
                        <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{ind.description}</p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line-soft pt-3.5">
                      {ind.componentCategories.slice(0, 5).map((cat) => (<span key={cat} className="rounded-xs border border-line-soft bg-paper px-2 py-0.5 text-2xs text-ink-secondary">
                          {cat}
                        </span>))}
                      {ind.componentCategories.length > 5 ? (<span className="rounded-xs border border-dashed border-line-strong px-2 py-0.5 font-mono text-2xs text-ink-muted">
                          +{ind.componentCategories.length - 5} more
                        </span>) : null}
                    </div>

                    <div className="mt-auto flex items-center justify-between pt-4 text-xs">
                      <span className="spec-label">
                        {ind.relevantMachinery.length} machinery · {ind.subcategories.length} subcategories
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-petrol-700">
                        Explore
                        <ArrowRight size={13} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5"/>
                      </span>
                    </div>
                  </Link>);
            })}
            </div>)}
        </section>
    </main>);
}
