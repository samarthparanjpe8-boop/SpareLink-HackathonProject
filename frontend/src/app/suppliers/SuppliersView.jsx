"use client";
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { DebouncedTextInput, FilterCheckbox, FilterField, FilterSelect, } from "@/components/public/FilterControls";
import { Breadcrumbs, PageIntro } from "@/components/public/PageIntro";
import { PublicPageFallback } from "@/components/public/PublicPageFallback";
import { SupplierCard } from "@/components/suppliers/SupplierCard";
import { PUBLIC_ROUTES } from "@/constants/routes";
import { SUPPLIER_TYPES } from "@/constants/supplierTypes";
import { industryService } from "@/services/industry.service";
import { supplierService } from "@/services/supplier.service";
function SuppliersDirectoryContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const industryId = searchParams.get("industryId") ?? "";
    const supplierType = (searchParams.get("supplierType") ?? "");
    const city = searchParams.get("city") ?? "";
    const brand = searchParams.get("brand") ?? "";
    const category = searchParams.get("category") ?? "";
    const search = searchParams.get("search") ?? "";
    const verified = searchParams.get("verified") === "true";
    const sort = (searchParams.get("sort") ?? "verified_first");
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const [industries, setIndustries] = React.useState([]);
    const [suppliers, setSuppliers] = React.useState([]);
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
        router.replace(`${PUBLIC_ROUTES.suppliers}?${next.toString()}`, { scroll: false });
    }, [router, searchParams]);
    React.useEffect(() => {
        industryService.listIndustries().then(setIndustries).catch(() => { });
    }, []);
    React.useEffect(() => {
        const controller = new AbortController();
        supplierService
            .listSuppliers({
            industryId: industryId || undefined,
            supplierType: supplierType || undefined,
            city: city || undefined,
            brand: brand || undefined,
            category: category || undefined,
            search: search || undefined,
            verified: verified || undefined,
            sort,
            page,
            limit: 12,
        }, { signal: controller.signal })
            .then((res) => {
            if (controller.signal.aborted)
                return;
            setError(null);
            setSuppliers(res.data);
            setPagination(res.pagination);
        })
            .catch((err) => {
            if (controller.signal.aborted)
                return;
            setError(err instanceof Error ? err.message : "Failed to load supplier directory.");
        })
            .finally(() => {
            if (!controller.signal.aborted)
                setLoading(false);
        });
        return () => controller.abort();
    }, [industryId, supplierType, city, brand, category, search, verified, sort, page]);
    const clearAll = () => router.replace(PUBLIC_ROUTES.suppliers, { scroll: false });
    return (<main id="main-content" className="min-h-[65dvh] bg-paper">
      <PageIntro above={<Breadcrumbs items={[{ label: "Home", href: PUBLIC_ROUTES.home }, { label: "Suppliers" }]}/>} title="Supplier Directory" description="Filter industrial spare-parts suppliers by supplier classification, industry specialisation, brand, category, city, and verification status."/>

      <div className="mx-auto grid max-w-shell gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:px-8">
        <aside className="space-y-4 rounded-md border border-line bg-paper-raised p-4 lg:sticky lg:top-20 lg:self-start">
          <div className="flex items-center justify-between border-b border-line-soft pb-2.5">
            <h2 className="spec-label text-ink">Filters</h2>
            <button type="button" onClick={clearAll} className="text-xs font-medium text-petrol-700 hover:underline">
              Reset
            </button>
          </div>

          <FilterField label="Search suppliers" htmlFor="sup-search">
            <DebouncedTextInput key={`search-${search}`} id="sup-search" defaultValue={search} placeholder="Business name, service…" onCommit={(val) => updateQuery({ search: val || undefined })}/>
          </FilterField>

          <FilterField label="Supplier type" htmlFor="sup-type">
            <FilterSelect id="sup-type" value={supplierType} onChange={(val) => updateQuery({ supplierType: val || undefined })} options={[
            { value: "", label: "All supplier types" },
            ...SUPPLIER_TYPES.map((t) => ({ value: t.code, label: t.label })),
        ]}/>
          </FilterField>

          <FilterField label="Industry vertical" htmlFor="sup-industry">
            <FilterSelect id="sup-industry" value={industryId} onChange={(val) => updateQuery({ industryId: val || undefined })} options={[
            { value: "", label: "All industries" },
            ...industries.map((i) => ({ value: i._id, label: i.name })),
        ]}/>
          </FilterField>

          <FilterField label="Category" htmlFor="sup-cat">
            <DebouncedTextInput key={`cat-${category}`} id="sup-cat" defaultValue={category} placeholder="e.g. Bearings, Valves" onCommit={(val) => updateQuery({ category: val || undefined })}/>
          </FilterField>

          <FilterField label="Brand supported" htmlFor="sup-brand">
            <DebouncedTextInput key={`brand-${brand}`} id="sup-brand" defaultValue={brand} placeholder="e.g. SKF, Siemens" onCommit={(val) => updateQuery({ brand: val || undefined })}/>
          </FilterField>

          <FilterField label="City" htmlFor="sup-city">
            <DebouncedTextInput key={`city-${city}`} id="sup-city" defaultValue={city} placeholder="e.g. Pune, Ahmedabad" onCommit={(val) => updateQuery({ city: val || undefined })}/>
          </FilterField>

          <FilterCheckbox id="sup-verified" checked={verified} onChange={(checked) => updateQuery({ verified: checked ? "true" : undefined })} label="Verified suppliers only"/>
        </aside>

        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <p className="spec-label">
              {loading ? "Loading suppliers…" : `${pagination.total} supplier(s) found`}
            </p>
            <div className="w-52">
              <FilterSelect aria-label="Sort suppliers" value={sort} onChange={(val) => updateQuery({ sort: val })} options={[
            { value: "verified_first", label: "Verified first" },
            { value: "alphabetical", label: "Name (A–Z)" },
            { value: "newest", label: "Newest first" },
        ]}/>
            </div>
          </div>

          {loading ? (<div className="grid gap-4 md:grid-cols-2">
              {Array.from({ length: 6 }).map((_, idx) => (<div key={idx} className="rounded-md border border-line bg-paper-raised p-5">
                  <Skeleton className="h-6 w-48"/>
                  <Skeleton className="mt-3 h-4 w-32"/>
                  <Skeleton className="mt-5 h-3 w-full"/>
                </div>))}
            </div>) : error ? (<EmptyState title="Unable to load suppliers" description={error} action={<Button variant="secondary" size="sm" onClick={() => window.location.reload()}>Try again</Button>}/>) : suppliers.length === 0 ? (<EmptyState title="No suppliers matched your filters" description="Try widening your supplier type, industry, city, or brand filter." action={<Button variant="secondary" size="sm" onClick={clearAll}>Clear filters</Button>}/>) : (<>
              <div className="grid gap-4 md:grid-cols-2">
                {suppliers.map((sup) => (<SupplierCard key={sup._id} supplier={sup}/>))}
              </div>
              {pagination.totalPages > 1 ? (<div className="mt-8 flex justify-center">
                  <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={(nextPage) => updateQuery({ page: String(nextPage) })}/>
                </div>) : null}
              <div className="mt-8 flex justify-end">
                <Button variant="ghost" size="sm" onClick={clearAll}>
                  Clear all filters
                </Button>
              </div>
            </>)}
        </section>
      </div>
    </main>);
}
export function SuppliersView() {
    return (<React.Suspense fallback={<PublicPageFallback cards={6}/>}>
      <SuppliersDirectoryContent />
    </React.Suspense>);
}
