"use client";
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { PartCard } from "@/components/parts/PartCard";
import { DebouncedTextInput, FilterCheckbox, FilterField, FilterSelect, } from "@/components/public/FilterControls";
import { Breadcrumbs, PageIntro } from "@/components/public/PageIntro";
import { PublicPageFallback } from "@/components/public/PublicPageFallback";
import { PUBLIC_ROUTES } from "@/constants/routes";
import { SUPPLIER_TYPES } from "@/constants/supplierTypes";
import { industryService } from "@/services/industry.service";
import { partService } from "@/services/part.service";
function PublicPartsContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const q = searchParams.get("q") ?? "";
    const industryId = searchParams.get("industryId") ?? "";
    const componentCategory = searchParams.get("componentCategory") ?? "";
    const supplierType = (searchParams.get("supplierType") ?? "");
    const brand = searchParams.get("brand") ?? "";
    const condition = (searchParams.get("condition") ?? "");
    const availabilityStatus = (searchParams.get("availabilityStatus") ?? "");
    const verifiedOnly = searchParams.get("verifiedOnly") === "true";
    const sort = (searchParams.get("sort") ?? "relevance");
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const [industries, setIndustries] = React.useState([]);
    const [parts, setParts] = React.useState([]);
    const [facets, setFacets] = React.useState({ categories: [], brands: [] });
    const [pagination, setPagination] = React.useState({
        page: 1,
        limit: 12,
        total: 0,
        totalPages: 1,
    });
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);
    const updateQuery = React.useCallback((patch) => {
        const next = new URLSearchParams(searchParams.toString());
        for (const [k, v] of Object.entries(patch)) {
            if (!v)
                next.delete(k);
            else
                next.set(k, v);
        }
        if (!("page" in patch))
            next.delete("page");
        router.replace(`${PUBLIC_ROUTES.parts}?${next.toString()}`, { scroll: false });
    }, [router, searchParams]);
    React.useEffect(() => {
        industryService.listIndustries().then(setIndustries).catch(() => { });
    }, []);
    React.useEffect(() => {
        const controller = new AbortController();
        partService
            .searchParts({
            q: q || undefined,
            industryId: industryId || undefined,
            componentCategory: componentCategory || undefined,
            supplierType: supplierType || undefined,
            brand: brand || undefined,
            condition: condition || undefined,
            availabilityStatus: availabilityStatus || undefined,
            verifiedOnly: verifiedOnly || undefined,
            sort,
            page,
            limit: 12,
        }, { signal: controller.signal })
            .then((res) => {
            if (controller.signal.aborted)
                return;
            setError(null);
            setParts(res.data);
            setPagination(res.pagination);
            if (res.facets)
                setFacets(res.facets);
        })
            .catch((err) => {
            if (controller.signal.aborted)
                return;
            setError(err instanceof Error ? err.message : "Failed to load spare parts.");
        })
            .finally(() => {
            if (!controller.signal.aborted)
                setLoading(false);
        });
        return () => controller.abort();
    }, [q, industryId, componentCategory, supplierType, brand, condition, availabilityStatus, verifiedOnly, sort, page]);
    const clearAll = () => router.replace(PUBLIC_ROUTES.parts, { scroll: false });
    return (<main id="main-content" className="min-h-[65dvh] bg-paper">
      <PageIntro above={<Breadcrumbs items={[{ label: "Home", href: PUBLIC_ROUTES.home }, { label: "Spare Parts" }]}/>} title="Spare Parts Catalogue" description="Search verified industrial spare parts by part number, machinery, brand, category, condition, and supplier type."/>

      <div className="mx-auto grid max-w-shell gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:px-8">
        <aside className="space-y-4 rounded-md border border-line bg-paper-raised p-4 lg:sticky lg:top-20 lg:self-start">
          <div className="flex items-center justify-between border-b border-line-soft pb-2.5">
            <h2 className="spec-label text-ink">Filters</h2>
            <button type="button" onClick={clearAll} className="text-xs font-medium text-petrol-700 hover:underline">
              Reset
            </button>
          </div>

          <FilterField label="Search" htmlFor="part-q">
            <DebouncedTextInput key={`q-${q}`} id="part-q" defaultValue={q} placeholder="Part name, number, brand…" onCommit={(val) => updateQuery({ q: val || undefined })}/>
          </FilterField>

          <FilterField label="Industry vertical" htmlFor="part-industry">
            <FilterSelect id="part-industry" value={industryId} onChange={(val) => updateQuery({ industryId: val || undefined })} options={[
            { value: "", label: "All industries" },
            ...industries.map((i) => ({ value: i._id, label: i.name })),
        ]}/>
          </FilterField>

          <FilterField label="Category" htmlFor="part-cat">
            <FilterSelect id="part-cat" value={componentCategory} onChange={(val) => updateQuery({ componentCategory: val || undefined })} options={[
            { value: "", label: "All categories" },
            ...facets.categories.map((c) => ({ value: c, label: c })),
        ]}/>
          </FilterField>

          <FilterField label="Brand" htmlFor="part-brand">
            <FilterSelect id="part-brand" value={brand} onChange={(val) => updateQuery({ brand: val || undefined })} options={[
            { value: "", label: "All brands" },
            ...facets.brands.map((b) => ({ value: b, label: b })),
        ]}/>
          </FilterField>

          <FilterField label="Supplier type" htmlFor="part-sup-type">
            <FilterSelect id="part-sup-type" value={supplierType} onChange={(val) => updateQuery({ supplierType: val || undefined })} options={[
            { value: "", label: "All supplier types" },
            ...SUPPLIER_TYPES.map((t) => ({ value: t.code, label: t.label })),
        ]}/>
          </FilterField>

          <FilterField label="Condition" htmlFor="part-cond">
            <FilterSelect id="part-cond" value={condition} onChange={(val) => updateQuery({ condition: val || undefined })} options={[
            { value: "", label: "Any condition" },
            { value: "new", label: "New" },
            { value: "refurbished", label: "Refurbished" },
            { value: "used", label: "Used" },
        ]}/>
          </FilterField>

          <FilterField label="Availability" htmlFor="part-avail">
            <FilterSelect id="part-avail" value={availabilityStatus} onChange={(val) => updateQuery({ availabilityStatus: val || undefined })} options={[
            { value: "", label: "Any availability" },
            { value: "in_stock", label: "In stock" },
            { value: "low_stock", label: "Low stock" },
            { value: "made_to_order", label: "Made to order" },
        ]}/>
          </FilterField>

          <FilterCheckbox id="part-verified" checked={verifiedOnly} onChange={(checked) => updateQuery({ verifiedOnly: checked ? "true" : undefined })} label="Verified suppliers only"/>
        </aside>

        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <p className="spec-label">
              {loading ? "Searching inventory…" : `${pagination.total} listing(s) found`}
            </p>
            <div className="w-48">
              <FilterSelect aria-label="Sort spare parts" value={sort} onChange={(val) => updateQuery({ sort: val })} options={[
            { value: "relevance", label: "Relevance" },
            { value: "newest", label: "Newest first" },
            { value: "price_asc", label: "Price: low to high" },
            { value: "price_desc", label: "Price: high to low" },
        ]}/>
            </div>
          </div>

          {loading ? (<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (<div key={idx} className="rounded-md border border-line bg-paper-raised p-4">
                  <Skeleton className="h-32 w-full"/>
                  <Skeleton className="mt-3 h-5 w-3/4"/>
                  <Skeleton className="mt-2 h-4 w-1/2"/>
                </div>))}
            </div>) : error ? (<EmptyState title="Search unavailable" description={error} action={<Button variant="secondary" size="sm" onClick={() => window.location.reload()}>Try again</Button>}/>) : parts.length === 0 ? (<EmptyState title="No matching spare parts" description="Broaden your search terms or clear filters to view more inventory." action={<Button variant="secondary" size="sm" onClick={clearAll}>Clear filters</Button>}/>) : (<>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {parts.map((part) => (<PartCard key={part._id} part={part}/>))}
              </div>
              {pagination.totalPages > 1 ? (<div className="mt-8 flex justify-center">
                  <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={(nextPage) => updateQuery({ page: String(nextPage) })}/>
                </div>) : null}
            </>)}
        </section>
      </div>
    </main>);
}
export function PartsView() {
    return (<React.Suspense fallback={<PublicPageFallback cards={6}/>}>
      <PublicPartsContent />
    </React.Suspense>);
}
