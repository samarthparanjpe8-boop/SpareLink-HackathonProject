"use client";
import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { PartCard } from "@/components/parts/PartCard";
import { Breadcrumbs, PageIntro } from "@/components/public/PageIntro";
import { SupplierCard } from "@/components/suppliers/SupplierCard";
import { PUBLIC_ROUTES } from "@/constants/routes";
import { resolveIcon } from "@/lib/iconMap";
import { industryService } from "@/services/industry.service";
import { partService } from "@/services/part.service";
import { supplierService } from "@/services/supplier.service";
export function IndustryDetailView() {
    const params = useParams();
    const router = useRouter();
    const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
    const [industry, setIndustry] = React.useState(null);
    const [suppliers, setSuppliers] = React.useState([]);
    const [parts, setParts] = React.useState([]);
    const [partQuery, setPartQuery] = React.useState("");
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);
    React.useEffect(() => {
        if (!slug)
            return;
        const controller = new AbortController();
        industryService
            .getIndustry(slug, { signal: controller.signal })
            .then(async (detail) => {
            if (controller.signal.aborted)
                return;
            setError(null);
            setIndustry(detail);
            const [supRes, partRes] = await Promise.all([
                supplierService.listSuppliers({ industryId: detail._id, limit: 6 }, { signal: controller.signal }),
                partService.listParts({ industryId: detail._id, limit: 6 }, { signal: controller.signal }),
            ]);
            if (controller.signal.aborted)
                return;
            setSuppliers(supRes.data);
            setParts(partRes.data);
        })
            .catch((err) => {
            if (controller.signal.aborted)
                return;
            setError(err instanceof Error ? err.message : "Failed to load industry details.");
        })
            .finally(() => {
            if (!controller.signal.aborted)
                setLoading(false);
        });
        return () => controller.abort();
    }, [slug]);
    const handleSearch = (e) => {
        e.preventDefault();
        if (!industry)
            return;
        const qs = new URLSearchParams({ industryId: industry._id });
        if (partQuery.trim())
            qs.set("q", partQuery.trim());
        router.push(`${PUBLIC_ROUTES.parts}?${qs.toString()}`);
    };
    return (<main id="main-content" className="min-h-[65dvh] bg-paper">
        {loading ? (<div className="mx-auto max-w-shell px-4 py-12 sm:px-6 lg:px-8">
            <Skeleton className="h-8 w-72"/>
            <Skeleton className="mt-4 h-4 w-full max-w-xl"/>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {[0, 1, 2].map((i) => (<Skeleton key={i} className="h-44 w-full"/>))}
            </div>
          </div>) : error || !industry ? (<div className="mx-auto max-w-shell px-4 py-16 sm:px-6 lg:px-8">
            <EmptyState title="Industry not found" description={error ?? "This industry vertical does not exist or is inactive."} action={<Button asChild variant="secondary" size="sm"><Link href={PUBLIC_ROUTES.industries}>Browse all industries</Link></Button>}/>
          </div>) : (<>
            <PageIntro above={<Breadcrumbs items={[
                    { label: "Home", href: PUBLIC_ROUTES.home },
                    { label: "Industries", href: PUBLIC_ROUTES.industries },
                    { label: industry.name },
                ]}/>} title={industry.name} description={industry.description} actions={<form onSubmit={handleSearch} className="flex w-full gap-2 sm:w-auto">
                  <div className="relative flex-1 sm:w-64">
                    <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"/>
                    <input type="search" value={partQuery} onChange={(e) => setPartQuery(e.target.value)} placeholder="Search parts in vertical…" className={fieldControlClass({ className: "pl-9" })}/>
                  </div>
                  <Button type="submit" variant="primary" size="md">
                    Search
                  </Button>
                </form>}/>

            <div className="mx-auto max-w-shell space-y-12 px-4 py-10 sm:px-6 lg:px-8">
              <div className="grid gap-6 md:grid-cols-3">
                <div className="rounded-md border border-line bg-paper-raised p-5">
                  <div className="flex items-center gap-2 text-petrol-700">
                    {React.createElement(resolveIcon(industry.icon), { size: 17, "aria-hidden": true })}
                    <h2 className="spec-label text-petrol-700">Subcategories</h2>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {industry.subcategories.map((s) => (<Badge key={s} tone="neutral" size="sm" mono={false}>
                        {s}
                      </Badge>))}
                  </div>
                </div>

                <div className="rounded-md border border-line bg-paper-raised p-5">
                  <h2 className="spec-label text-petrol-700">Machinery categories</h2>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {industry.relevantMachinery.map((m) => (<span key={m} className="rounded-xs border border-line bg-paper px-2 py-0.5 font-mono text-2xs text-ink-secondary">
                        {m}
                      </span>))}
                  </div>
                </div>

                <div className="rounded-md border border-line bg-paper-raised p-5">
                  <h2 className="spec-label text-petrol-700">Spare-part categories</h2>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {industry.componentCategories.map((c) => (<Link key={c} href={`${PUBLIC_ROUTES.parts}?industryId=${encodeURIComponent(industry._id)}&componentCategory=${encodeURIComponent(c)}`} className="rounded-xs border border-line-soft bg-paper px-2 py-0.5 text-2xs font-medium text-ink-secondary transition-colors hover:border-petrol-600 hover:text-petrol-800">
                        {c}
                      </Link>))}
                  </div>
                </div>
              </div>

              <section>
                <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
                  <div>
                    <p className="spec-label">Live listings</p>
                    <h2 className="font-display text-2xl font-bold text-ink">
                      Spare parts for {industry.name}
                    </h2>
                  </div>
                  <Button asChild variant="secondary" size="sm">
                    <Link href={`${PUBLIC_ROUTES.parts}?industryId=${encodeURIComponent(industry._id)}`}>
                      View all parts
                      <ArrowRight size={14} aria-hidden="true"/>
                    </Link>
                  </Button>
                </div>
                {parts.length === 0 ? (<EmptyState title="No parts listed yet" description="Suppliers serving this vertical have not published active listings yet."/>) : (<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {parts.map((part) => (<PartCard key={part._id} part={part}/>))}
                  </div>)}
              </section>

              <section>
                <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
                  <div>
                    <p className="spec-label">Specialised network</p>
                    <h2 className="font-display text-2xl font-bold text-ink">
                      Suppliers serving {industry.name}
                    </h2>
                  </div>
                  <Button asChild variant="secondary" size="sm">
                    <Link href={`${PUBLIC_ROUTES.suppliers}?industryId=${encodeURIComponent(industry._id)}`}>
                      View all suppliers
                      <ArrowRight size={14} aria-hidden="true"/>
                    </Link>
                  </Button>
                </div>
                {suppliers.length === 0 ? (<EmptyState title="No suppliers found yet" description="No registered suppliers are assigned to this industry vertical yet."/>) : (<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {suppliers.map((sup) => (<SupplierCard key={sup._id} supplier={sup}/>))}
                  </div>)}
              </section>
            </div>
          </>)}
    </main>);
}
