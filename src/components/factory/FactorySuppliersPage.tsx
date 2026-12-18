"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bookmark, BookmarkCheck, LayoutGrid, Map as MapIcon, MapPin, RefreshCw, Search, X } from "lucide-react";

import { SupplierTypeBadge, VerificationBadge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { useToast } from "@/components/common/Toast";
import { fieldControlClass } from "@/components/common/fieldStyles";
import {
  DebouncedTextInput,
  FilterCheckbox,
  FilterSelect,
  type SelectOption,
} from "@/components/public/FilterControls";
import { SupplierCard } from "@/components/suppliers/SupplierCard";
import { SUPPLIER_TYPES, SUPPLIER_TYPE_BY_CODE } from "@/constants/supplierTypes";
import {
  listDemoSavedSuppliers,
  queryDemoSuppliers,
  toggleDemoSavedSupplier,
} from "@/lib/demoFactoryData";
import { getErrorMessage, isAbortError } from "@/lib/errors";
import { formatDistance, formatNumber } from "@/lib/formatters";
import { latLngFromGeoPoint } from "@/lib/geo";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { useIndustry } from "@/providers/IndustryProvider";
import { factoryService, supplierService } from "@/services";
import type {
  PaginatedResponse,
  PartView,
  SupplierListParams,
  SupplierProfile,
  SupplierSortOption,
  SupplierType,
} from "@/types";

import { FactoryPageHeader } from "./FactoryPageHeader";
import { RequestModal } from "./RequestModal";
import { SupplierQuickDrawer } from "./SupplierQuickDrawer";
import { SuppliersMultiMap, type MappedSupplier } from "./SuppliersMultiMap";

const PAGE_LIMIT = 12;

const SORT_OPTIONS: readonly SelectOption[] = [
  { value: "verified_first", label: "Sort: Verified first" },
  { value: "distance", label: "Sort: Nearest first" },
  { value: "alphabetical", label: "Sort: A–Z" },
  { value: "newest", label: "Sort: Newest" },
];

const RADIUS_OPTIONS: readonly SelectOption[] = [
  { value: "", label: "Any distance" },
  { value: "25", label: "Within 25 km" },
  { value: "50", label: "Within 50 km" },
  { value: "100", label: "Within 100 km" },
  { value: "250", label: "Within 250 km" },
  { value: "500", label: "Within 500 km" },
];

/**
 * FactorySuppliersPage (section 7.3): directory of verified and regional
 * industrial suppliers with grid/map toggle, save toggle, full filters,
 * supplier profile drawer and direct part requesting.
 */
export function FactorySuppliersPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { factoryProfile, isDemo } = useAuth();
  const { industries, scopedIndustries, activeIndustryId } = useIndustry();
  const { toast } = useToast();

  const [reloadKey, setReloadKey] = React.useState(0);
  const [response, setResponse] = React.useState<PaginatedResponse<SupplierProfile> | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [savedIds, setSavedIds] = React.useState<Set<string>>(() => new Set());
  const [savePendingId, setSavePendingId] = React.useState<string | null>(null);
  const [selectedMapSupplierId, setSelectedMapSupplierId] = React.useState<string | null>(null);
  const [inspectSupplier, setInspectSupplier] = React.useState<SupplierProfile | null>(null);
  const [requestPart, setRequestPart] = React.useState<PartView | null>(null);

  const factoryCoords = React.useMemo(
    () => latLngFromGeoPoint(factoryProfile?.location),
    [factoryProfile?.location],
  );

  const viewMode: "grid" | "map" = searchParams.get("view") === "map" ? "map" : "grid";
  const rawIndustryParam = searchParams.get("industryId");
  const effectiveIndustryId =
    rawIndustryParam === "all"
      ? undefined
      : rawIndustryParam || activeIndustryId || undefined;

  const filters: SupplierListParams = React.useMemo(() => {
    const pageRaw = Number(searchParams.get("page") ?? "1");
    const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1;
    const radiusRaw = searchParams.get("radiusKm");
    const radiusNum = radiusRaw ? Number(radiusRaw) : undefined;
    return {
      search: searchParams.get("search") || undefined,
      industryId: effectiveIndustryId,
      supplierType: (searchParams.get("supplierType") as SupplierType) || undefined,
      category: searchParams.get("category") || undefined,
      city: searchParams.get("city") || undefined,
      verified: searchParams.get("verified") === "true" ? true : undefined,
      radiusKm: radiusNum && Number.isFinite(radiusNum) ? radiusNum : undefined,
      lat: factoryCoords?.lat,
      lng: factoryCoords?.lng,
      sort: ((searchParams.get("sort") as SupplierSortOption) || "verified_first"),
      page,
      limit: PAGE_LIMIT,
    };
  }, [searchParams, effectiveIndustryId, factoryCoords]);

  const updateParams = React.useCallback(
    (patch: Record<string, string | undefined>, resetPage = true) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, val] of Object.entries(patch)) {
        if (val === undefined || val === "") next.delete(key);
        else next.set(key, val);
      }
      if (resetPage) next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const clearFilters = React.useCallback(() => {
    const next = new URLSearchParams();
    if (viewMode === "map") next.set("view", "map");
    if (activeIndustryId) next.set("industryId", "all");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [activeIndustryId, pathname, router, viewMode]);

  /* Load saved supplier IDs */
  React.useEffect(() => {
    if (isDemo) {
      queueMicrotask(() => {
        setSavedIds(new Set(listDemoSavedSuppliers().map((s) => s.supplierId)));
      });
      return;
    }
    const controller = new AbortController();
    factoryService
      .listSavedSuppliers({ signal: controller.signal })
      .then((list) => setSavedIds(new Set(list.map((item) => item.supplierId))))
      .catch(() => {});
    return () => controller.abort();
  }, [isDemo]);

  /* Load suppliers */
  const filtersKey = JSON.stringify(filters);
  React.useEffect(() => {
    if (isDemo) {
      queueMicrotask(() => {
        setResponse(queryDemoSuppliers(filters));
        setLoading(false);
        setError(null);
      });
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        setLoading(true);
        setError(null);
      }
    });

    supplierService
      .listSuppliers(filters, { signal: controller.signal })
      .then((res) => {
        if (cancelled) return;
        setResponse(res);
        setLoading(false);
      })
      .catch((caught) => {
        if (cancelled || isAbortError(caught)) return;
        setError(getErrorMessage(caught, "Could not load suppliers."));
        setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- filtersKey tracks all filter fields
  }, [isDemo, filtersKey, reloadKey]);

  const handleToggleSave = async (supplier: SupplierProfile) => {
    const currentlySaved = savedIds.has(supplier._id);
    setSavePendingId(supplier._id);
    try {
      if (isDemo) {
        toggleDemoSavedSupplier(supplier._id, !currentlySaved);
      } else if (currentlySaved) {
        await factoryService.unsaveSupplier(supplier._id);
      } else {
        await factoryService.saveSupplier(supplier._id);
      }
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (currentlySaved) next.delete(supplier._id);
        else next.add(supplier._id);
        return next;
      });
      toast({
        tone: "success",
        title: currentlySaved ? "Removed from saved suppliers" : "Supplier saved",
        description: supplier.businessName,
      });
    } catch (caught) {
      toast({
        tone: "error",
        title: "Could not update saved supplier",
        description: getErrorMessage(caught),
      });
    } finally {
      setSavePendingId(null);
    }
  };

  const industryOptions = React.useMemo<SelectOption[]>(() => {
    const scopedSet = new Set(scopedIndustries.map((i) => i._id));
    return [
      { value: "all", label: "All industries" },
      ...industries.map((ind) => ({
        value: ind._id,
        label: scopedSet.has(ind._id) ? `${ind.name} (Your plant)` : ind.name,
      })),
    ];
  }, [industries, scopedIndustries]);

  const supplierTypeOptions = React.useMemo<SelectOption[]>(() => {
    return [
      { value: "", label: "All supplier types" },
      ...SUPPLIER_TYPES.map((t) => ({ value: t.code, label: t.shortLabel })),
    ];
  }, []);

  const suppliers = React.useMemo(() => response?.data ?? [], [response?.data]);
  const pagination = response?.pagination;

  const mappedSuppliers = React.useMemo<MappedSupplier[]>(() => {
    const result: MappedSupplier[] = [];
    for (const supplier of suppliers) {
      const coords = latLngFromGeoPoint(supplier.location);
      if (coords) result.push({ supplier, coords });
    }
    return result;
  }, [suppliers]);

  const unmappedCount = suppliers.length - mappedSuppliers.length;
  const hasFilters = Boolean(
    filters.search ||
      filters.industryId ||
      filters.supplierType ||
      filters.category ||
      filters.city ||
      filters.verified ||
      filters.radiusKm,
  );

  return (
    <div className="space-y-6">
      <FactoryPageHeader
        title="Suppliers"
        description="Discover verified OEMs, authorised dealers, refurbishment specialists and regional stockists serving your industry."
        actions={
          <div
            role="group"
            aria-label="Supplier view mode"
            className="inline-flex rounded-md border border-line-strong bg-paper-raised p-0.5 shadow-card"
          >
            <button
              type="button"
              aria-pressed={viewMode === "grid"}
              onClick={() => updateParams({ view: undefined }, false)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-sm px-3 text-xs font-semibold transition-colors",
                viewMode === "grid"
                  ? "bg-petrol-600 text-paper-raised"
                  : "text-ink-secondary hover:bg-paper-sunk hover:text-ink",
              )}
            >
              <LayoutGrid size={14} aria-hidden="true" />
              Grid
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "map"}
              onClick={() => updateParams({ view: "map" }, false)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-sm px-3 text-xs font-semibold transition-colors",
                viewMode === "map"
                  ? "bg-petrol-600 text-paper-raised"
                  : "text-ink-secondary hover:bg-paper-sunk hover:text-ink",
              )}
            >
              <MapIcon size={14} aria-hidden="true" />
              Map
            </button>
          </div>
        }
      />

      {/* Filter & search bar */}
      <section
        aria-label="Supplier filters"
        className="space-y-3 rounded-md border border-line bg-paper-raised p-4 shadow-card"
      >
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div className="relative xl:col-span-2">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
            />
            <DebouncedTextInput
              key={`search-${filters.search ?? ""}`}
              defaultValue={filters.search ?? ""}
              onCommit={(val) => updateParams({ search: val || undefined })}
              placeholder="Search supplier name, brand (SKF, Alfa Laval), or city…"
              aria-label="Search suppliers"
              className={fieldControlClass({ className: "pl-9" })}
            />
          </div>

          <FilterSelect
            aria-label="Filter by industry"
            value={effectiveIndustryId ?? "all"}
            onChange={(val) => updateParams({ industryId: val })}
            options={industryOptions}
          />

          <FilterSelect
            aria-label="Filter by supplier type"
            value={filters.supplierType ?? ""}
            onChange={(val) => updateParams({ supplierType: val || undefined })}
            options={supplierTypeOptions}
          />

          <FilterSelect
            aria-label="Sort suppliers"
            value={filters.sort ?? "verified_first"}
            onChange={(val) => updateParams({ sort: val })}
            options={SORT_OPTIONS}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-40">
              <DebouncedTextInput
                key={`city-${filters.city ?? ""}`}
                defaultValue={filters.city ?? ""}
                onCommit={(val) => updateParams({ city: val || undefined })}
                placeholder="City (e.g. Nagpur)"
                aria-label="Filter by city"
              />
            </div>

            <div className="w-40">
              <FilterSelect
                aria-label="Distance radius"
                value={filters.radiusKm !== undefined ? String(filters.radiusKm) : ""}
                onChange={(val) => updateParams({ radiusKm: val || undefined })}
                options={RADIUS_OPTIONS}
                disabled={!factoryCoords}
              />
            </div>

            <FilterCheckbox
              id="suppliers-verified-only"
              checked={Boolean(filters.verified)}
              onChange={(checked) => updateParams({ verified: checked ? "true" : undefined })}
              label="Verified only"
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="spec-label">
              {loading
                ? "Loading…"
                : pagination
                  ? `${formatNumber(pagination.total)} supplier${pagination.total === 1 ? "" : "s"}`
                  : "0 suppliers"}
            </span>
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-petrol-700 hover:underline"
              >
                <X size={12} aria-hidden="true" />
                Reset
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {/* Content */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="rounded-md border border-line bg-paper-raised p-4">
              <Skeleton className="h-11 w-3/4" />
              <Skeleton className="mt-3 h-3 w-1/2" />
              <Skeleton className="mt-5 h-16 w-full" />
            </div>
          ))}
        </div>
      ) : error ? (
        <EmptyState
          tone="error"
          title="Could not load suppliers"
          description={error}
          action={
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw size={14} aria-hidden="true" />}
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Retry
            </Button>
          }
        />
      ) : suppliers.length === 0 ? (
        <EmptyState
          eyebrow="0 matching suppliers"
          title="No suppliers match these filters"
          description="Try widening the distance radius, switching supplier type, or searching across all industries."
          action={
            <Button variant="primary" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : viewMode === "map" ? (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <SuppliersMultiMap
                suppliers={mappedSuppliers}
                factoryCoords={factoryCoords}
                factoryName={factoryProfile?.companyName}
                selectedId={selectedMapSupplierId}
                onSelectSupplier={(sup) => setSelectedMapSupplierId(sup._id)}
                className="h-[30rem] w-full overflow-hidden rounded-md border border-line bg-paper-sunk [&_.leaflet-container]:font-sans [&_.leaflet-popup-content]:text-xs"
              />
              {unmappedCount > 0 ? (
                <p className="mt-2 text-xs text-ink-muted">
                  {unmappedCount} supplier{unmappedCount === 1 ? " does" : "s do"} not have verified map coordinates and{" "}
                  {unmappedCount === 1 ? "is" : "are"} shown only in the list.
                </p>
              ) : null}
            </div>

            <div className="flex max-h-[30rem] flex-col overflow-hidden rounded-md border border-line bg-paper-raised shadow-card lg:col-span-5">
              <div className="border-b border-line px-4 py-3">
                <p className="spec-label">Directory results ({suppliers.length})</p>
              </div>
              <ul className="min-h-0 flex-1 divide-y divide-line-soft overflow-y-auto">
                {suppliers.map((sup) => {
                  const isSaved = savedIds.has(sup._id);
                  const pending = savePendingId === sup._id;
                  const active = selectedMapSupplierId === sup._id;
                  const hasCoords = Boolean(latLngFromGeoPoint(sup.location));

                  return (
                    <li
                      key={sup._id}
                      className={cn(
                        "p-3.5 transition-colors",
                        active ? "bg-petrol-50/70" : "hover:bg-paper-elevated",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (hasCoords) setSelectedMapSupplierId(sup._id);
                            else setInspectSupplier(sup);
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="truncate font-display text-lg font-bold leading-tight text-ink">
                            {sup.businessName}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <SupplierTypeBadge type={sup.supplierType} compact />
                            <VerificationBadge status={sup.verificationStatus} />
                          </div>
                          <p className="mt-1.5 flex items-center gap-1 text-xs text-ink-muted">
                            <MapPin size={12} aria-hidden="true" className="shrink-0" />
                            <span className="truncate">
                              {[sup.city, sup.state].filter(Boolean).join(", ")}
                              {typeof sup.distanceKm === "number"
                                ? ` · ${formatDistance(sup.distanceKm)}`
                                : ""}
                            </span>
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleToggleSave(sup)}
                          disabled={pending}
                          aria-label={isSaved ? `Unsave ${sup.businessName}` : `Save ${sup.businessName}`}
                          aria-pressed={isSaved}
                          className={cn(
                            "inline-flex size-8 shrink-0 items-center justify-center rounded-sm border transition-colors",
                            isSaved
                              ? "border-petrol-600 bg-petrol-50 text-petrol-700"
                              : "border-line bg-paper text-ink-muted hover:border-line-strong hover:text-ink",
                          )}
                        >
                          {isSaved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                        </button>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                        <span className="truncate text-ink-muted">
                          {SUPPLIER_TYPE_BY_CODE[sup.supplierType]?.shortLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => setInspectSupplier(sup)}
                          className="shrink-0 font-semibold text-petrol-700 hover:underline"
                        >
                          Inspect profile →
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {pagination ? (
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              totalItems={pagination.total}
              pageSize={pagination.limit}
              itemLabel="suppliers"
              onPageChange={(nextPage) => updateParams({ page: String(nextPage) }, false)}
              hideOnSinglePage
            />
          ) : null}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {suppliers.map((sup) => {
              const isSaved = savedIds.has(sup._id);
              const pending = savePendingId === sup._id;
              return (
                <SupplierCard
                  key={sup._id}
                  supplier={sup}
                  onInspect={(s) => setInspectSupplier(s)}
                  headerAction={
                    <Button
                      variant={isSaved ? "secondary" : "ghost"}
                      size="icon-sm"
                      loading={pending}
                      aria-label={isSaved ? `Remove ${sup.businessName} from saved` : `Save ${sup.businessName}`}
                      aria-pressed={isSaved}
                      onClick={() => void handleToggleSave(sup)}
                      className={cn(isSaved && "border-petrol-300 bg-petrol-50 text-petrol-700")}
                    >
                      {isSaved ? <BookmarkCheck size={15} aria-hidden="true" /> : <Bookmark size={15} aria-hidden="true" />}
                    </Button>
                  }
                />
              );
            })}
          </div>

          {pagination ? (
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              totalItems={pagination.total}
              pageSize={pagination.limit}
              itemLabel="suppliers"
              onPageChange={(nextPage) => updateParams({ page: String(nextPage) }, false)}
              hideOnSinglePage
            />
          ) : null}
        </>
      )}

      {/* Supplier Quick-View Drawer */}
      <SupplierQuickDrawer
        supplier={inspectSupplier}
        open={Boolean(inspectSupplier)}
        onOpenChange={(open) => {
          if (!open) setInspectSupplier(null);
        }}
        isSaved={inspectSupplier ? savedIds.has(inspectSupplier._id) : false}
        onToggleSave={(s) => void handleToggleSave(s)}
        savePending={inspectSupplier ? savePendingId === inspectSupplier._id : false}
        onRequestPart={(p) => {
          setInspectSupplier(null);
          setRequestPart(p);
        }}
      />

      <RequestModal
        part={requestPart}
        open={Boolean(requestPart)}
        onOpenChange={(open) => {
          if (!open) setRequestPart(null);
        }}
      />
    </div>
  );
}
