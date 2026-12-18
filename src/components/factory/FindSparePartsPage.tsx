"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Dialog } from "radix-ui";
import { RefreshCw, Search, SlidersHorizontal, X } from "lucide-react";

import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { useToast } from "@/components/common/Toast";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { PartCard } from "@/components/parts/PartCard";
import {
  DebouncedTextInput,
  FilterCheckbox,
  FilterField,
  FilterSelect,
  type SelectOption,
} from "@/components/public/FilterControls";
import { SUPPLIER_TYPES, SUPPLIER_TYPE_BY_CODE } from "@/constants/supplierTypes";
import {
  listDemoSavedSuppliers,
  queryDemoParts,
  toggleDemoSavedSupplier,
} from "@/lib/demoFactoryData";
import { getErrorMessage, isAbortError } from "@/lib/errors";
import { latLngFromGeoPoint } from "@/lib/geo";
import { formatNumber } from "@/lib/formatters";
import { useAuth } from "@/providers/AuthProvider";
import { useIndustry } from "@/providers/IndustryProvider";
import { factoryService, partService } from "@/services";
import type {
  AvailabilityStatus,
  PartCondition,
  PartListParams,
  PartListResponse,
  PartSortOption,
  PartView,
  SupplierProfile,
  SupplierType,
} from "@/types";

import { FactoryPageHeader } from "./FactoryPageHeader";
import { PartQuickModal } from "./PartQuickModal";
import { RequestModal } from "./RequestModal";
import { SupplierQuickDrawer } from "./SupplierQuickDrawer";

const PAGE_LIMIT = 12;

const SORT_OPTIONS: readonly SelectOption[] = [
  { value: "relevance", label: "Sort: Relevance" },
  { value: "distance", label: "Sort: Nearest first" },
  { value: "price_asc", label: "Price: Low to high" },
  { value: "price_desc", label: "Price: High to low" },
  { value: "newest", label: "Sort: Newest listings" },
];

const CONDITION_OPTIONS: readonly SelectOption[] = [
  { value: "", label: "All conditions" },
  { value: "new", label: "New" },
  { value: "refurbished", label: "Refurbished" },
  { value: "used", label: "Used" },
];

const AVAILABILITY_OPTIONS: readonly SelectOption[] = [
  { value: "", label: "All availability" },
  { value: "in_stock", label: "In stock" },
  { value: "low_stock", label: "Low stock" },
  { value: "made_to_order", label: "Made to order" },
  { value: "out_of_stock", label: "Out of stock" },
];

const RADIUS_OPTIONS: readonly SelectOption[] = [
  { value: "", label: "Any distance" },
  { value: "25", label: "Within 25 km" },
  { value: "50", label: "Within 50 km" },
  { value: "100", label: "Within 100 km" },
  { value: "250", label: "Within 250 km" },
  { value: "500", label: "Within 500 km" },
];

function parsePositiveNum(raw: string | null): number | undefined {
  if (!raw) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/**
 * FindSparePartsPage (section 7.2): keyword & part-number search, full
 * filter sidebar (industry, category, brand, supplier type, condition,
 * availability, price range, city/state, distance radius, verified only),
 * PartCard grid, spec inspection modal and RequestModal.
 */
export function FindSparePartsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { factoryProfile, isDemo } = useAuth();
  const { industries, scopedIndustries, activeIndustryId } = useIndustry();
  const { toast } = useToast();

  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);
  const [reloadKey, setReloadKey] = React.useState(0);
  const [response, setResponse] = React.useState<PartListResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  /* Modals / Drawers */
  const [requestPart, setRequestPart] = React.useState<PartView | null>(null);
  const [inspectPart, setInspectPart] = React.useState<PartView | null>(null);
  const [inspectSupplier, setInspectSupplier] = React.useState<SupplierProfile | null>(null);
  const [savedIds, setSavedIds] = React.useState<Set<string>>(() => new Set());
  const [savePendingId, setSavePendingId] = React.useState<string | null>(null);

  const factoryCoords = React.useMemo(
    () => latLngFromGeoPoint(factoryProfile?.location),
    [factoryProfile?.location],
  );

  /* URL-driven filter state. `industryId=all` explicitly overrides activeIndustryId. */
  const rawIndustryParam = searchParams.get("industryId");
  const effectiveIndustryId =
    rawIndustryParam === "all"
      ? undefined
      : rawIndustryParam || activeIndustryId || undefined;

  const filters: PartListParams = React.useMemo(() => {
    const pageRaw = Number(searchParams.get("page") ?? "1");
    const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1;
    return {
      q: searchParams.get("q") || undefined,
      industryId: effectiveIndustryId,
      componentCategory: searchParams.get("componentCategory") || undefined,
      supplierType: (searchParams.get("supplierType") as SupplierType) || undefined,
      brand: searchParams.get("brand") || undefined,
      minPrice: parsePositiveNum(searchParams.get("minPrice")),
      maxPrice: parsePositiveNum(searchParams.get("maxPrice")),
      availabilityStatus: (searchParams.get("availabilityStatus") as AvailabilityStatus) || undefined,
      condition: (searchParams.get("condition") as PartCondition) || undefined,
      city: searchParams.get("city") || undefined,
      state: searchParams.get("state") || undefined,
      verifiedOnly: searchParams.get("verifiedOnly") === "true" ? true : undefined,
      radiusKm: parsePositiveNum(searchParams.get("radiusKm")),
      lat: factoryCoords?.lat,
      lng: factoryCoords?.lng,
      sort: ((searchParams.get("sort") as PartSortOption) || "relevance"),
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

  const clearAllFilters = React.useCallback(() => {
    const next = new URLSearchParams();
    if (activeIndustryId) next.set("industryId", "all");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [activeIndustryId, pathname, router]);

  /* Load saved supplier IDs for SupplierQuickDrawer save toggle */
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
      .then((list) => setSavedIds(new Set(list.map((s) => s.supplierId))))
      .catch(() => {});
    return () => controller.abort();
  }, [isDemo]);

  /* Fetch parts whenever filters or reloadKey change */
  const filtersKey = JSON.stringify(filters);
  React.useEffect(() => {
    if (isDemo) {
      queueMicrotask(() => {
        setResponse(queryDemoParts(filters));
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

    const endpoint = filters.q ? partService.searchParts : partService.listParts;
    endpoint(filters, { signal: controller.signal })
      .then((res) => {
        if (cancelled) return;
        setResponse(res);
        setLoading(false);
      })
      .catch((caught) => {
        if (cancelled || isAbortError(caught)) return;
        setError(getErrorMessage(caught, "Could not load spare parts."));
        setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- filtersKey captures every filter field cleanly
  }, [isDemo, filtersKey, reloadKey]);

  const handleToggleSaveSupplier = async (supplier: SupplierProfile) => {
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

  /* Build select options */
  const industryOptions = React.useMemo<SelectOption[]>(() => {
    const scopedSet = new Set(scopedIndustries.map((i) => i._id));
    const sorted = [...industries].sort((a, b) => {
      const aMine = scopedSet.has(a._id) ? 0 : 1;
      const bMine = scopedSet.has(b._id) ? 0 : 1;
      return aMine - bMine || a.name.localeCompare(b.name);
    });
    return [
      { value: "all", label: "All industries" },
      ...sorted.map((ind) => ({
        value: ind._id,
        label: scopedSet.has(ind._id) ? `${ind.name} (Your plant)` : ind.name,
      })),
    ];
  }, [industries, scopedIndustries]);

  const categoryOptions = React.useMemo<SelectOption[]>(() => {
    const set = new Set<string>(response?.facets?.categories ?? []);
    const selectedInd = industries.find((i) => i._id === effectiveIndustryId);
    for (const c of selectedInd?.componentCategories ?? []) set.add(c);
    if (filters.componentCategory) set.add(filters.componentCategory);
    return [
      { value: "", label: "All categories" },
      ...Array.from(set)
        .sort()
        .map((c) => ({ value: c, label: c })),
    ];
  }, [response?.facets?.categories, industries, effectiveIndustryId, filters.componentCategory]);

  const brandOptions = React.useMemo<SelectOption[]>(() => {
    const set = new Set<string>(response?.facets?.brands ?? []);
    if (filters.brand) set.add(filters.brand);
    return [
      { value: "", label: "All brands / OEMs" },
      ...Array.from(set)
        .sort()
        .map((b) => ({ value: b, label: b })),
    ];
  }, [response?.facets?.brands, filters.brand]);

  const supplierTypeOptions = React.useMemo<SelectOption[]>(() => {
    return [
      { value: "", label: "All supplier types" },
      ...SUPPLIER_TYPES.map((t) => ({ value: t.code, label: t.shortLabel })),
    ];
  }, []);

  /* Active filter chips */
  const activeChips: { key: string; label: string; onClear: () => void }[] = [];
  if (filters.q) {
    activeChips.push({ key: "q", label: `Search: "${filters.q}"`, onClear: () => updateParams({ q: undefined }) });
  }
  if (filters.industryId) {
    const indName = industries.find((i) => i._id === filters.industryId)?.name ?? "Industry";
    activeChips.push({
      key: "industryId",
      label: `Industry: ${indName}`,
      onClear: () => updateParams({ industryId: "all" }),
    });
  }
  if (filters.componentCategory) {
    activeChips.push({
      key: "componentCategory",
      label: `Category: ${filters.componentCategory}`,
      onClear: () => updateParams({ componentCategory: undefined }),
    });
  }
  if (filters.brand) {
    activeChips.push({ key: "brand", label: `Brand: ${filters.brand}`, onClear: () => updateParams({ brand: undefined }) });
  }
  if (filters.supplierType) {
    activeChips.push({
      key: "supplierType",
      label: `Type: ${SUPPLIER_TYPE_BY_CODE[filters.supplierType]?.shortLabel ?? filters.supplierType}`,
      onClear: () => updateParams({ supplierType: undefined }),
    });
  }
  if (filters.condition) {
    activeChips.push({
      key: "condition",
      label: `Condition: ${filters.condition}`,
      onClear: () => updateParams({ condition: undefined }),
    });
  }
  if (filters.availabilityStatus) {
    activeChips.push({
      key: "availabilityStatus",
      label: `Availability: ${filters.availabilityStatus.replace(/_/g, " ")}`,
      onClear: () => updateParams({ availabilityStatus: undefined }),
    });
  }
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    activeChips.push({
      key: "price",
      label: `Price: ₹${filters.minPrice ?? 0} – ${filters.maxPrice !== undefined ? `₹${filters.maxPrice}` : "Any"}`,
      onClear: () => updateParams({ minPrice: undefined, maxPrice: undefined }),
    });
  }
  if (filters.city) {
    activeChips.push({ key: "city", label: `City: ${filters.city}`, onClear: () => updateParams({ city: undefined }) });
  }
  if (filters.state) {
    activeChips.push({ key: "state", label: `State: ${filters.state}`, onClear: () => updateParams({ state: undefined }) });
  }
  if (filters.radiusKm !== undefined) {
    activeChips.push({
      key: "radiusKm",
      label: `Within ${filters.radiusKm} km`,
      onClear: () => updateParams({ radiusKm: undefined }),
    });
  }
  if (filters.verifiedOnly) {
    activeChips.push({
      key: "verifiedOnly",
      label: "Verified suppliers only",
      onClear: () => updateParams({ verifiedOnly: undefined }),
    });
  }

  const filterSidebarContent = (
    <div className="space-y-4">
      <FilterField label="Industry vertical" htmlFor="filter-industry">
        <FilterSelect
          id="filter-industry"
          value={effectiveIndustryId ?? "all"}
          onChange={(val) => updateParams({ industryId: val })}
          options={industryOptions}
        />
      </FilterField>

      <FilterField label="Component category" htmlFor="filter-category">
        <FilterSelect
          id="filter-category"
          value={filters.componentCategory ?? ""}
          onChange={(val) => updateParams({ componentCategory: val || undefined })}
          options={categoryOptions}
        />
      </FilterField>

      <FilterField label="Brand / OEM" htmlFor="filter-brand">
        <FilterSelect
          id="filter-brand"
          value={filters.brand ?? ""}
          onChange={(val) => updateParams({ brand: val || undefined })}
          options={brandOptions}
        />
      </FilterField>

      <FilterField label="Supplier classification" htmlFor="filter-supplier-type">
        <FilterSelect
          id="filter-supplier-type"
          value={filters.supplierType ?? ""}
          onChange={(val) => updateParams({ supplierType: val || undefined })}
          options={supplierTypeOptions}
        />
      </FilterField>

      <div className="grid grid-cols-2 gap-2.5">
        <FilterField label="Condition" htmlFor="filter-condition">
          <FilterSelect
            id="filter-condition"
            value={filters.condition ?? ""}
            onChange={(val) => updateParams({ condition: val || undefined })}
            options={CONDITION_OPTIONS}
          />
        </FilterField>

        <FilterField label="Availability" htmlFor="filter-availability">
          <FilterSelect
            id="filter-availability"
            value={filters.availabilityStatus ?? ""}
            onChange={(val) => updateParams({ availabilityStatus: val || undefined })}
            options={AVAILABILITY_OPTIONS}
          />
        </FilterField>
      </div>

      <FilterField label="Unit price range (INR)">
        <div className="grid grid-cols-2 gap-2">
          <DebouncedTextInput
            key={`min-${searchParams.get("minPrice") ?? ""}`}
            defaultValue={searchParams.get("minPrice") ?? ""}
            onCommit={(val) => updateParams({ minPrice: val || undefined })}
            placeholder="Min ₹"
            inputMode="numeric"
            aria-label="Minimum price"
            className="font-mono"
          />
          <DebouncedTextInput
            key={`max-${searchParams.get("maxPrice") ?? ""}`}
            defaultValue={searchParams.get("maxPrice") ?? ""}
            onCommit={(val) => updateParams({ maxPrice: val || undefined })}
            placeholder="Max ₹"
            inputMode="numeric"
            aria-label="Maximum price"
            className="font-mono"
          />
        </div>
      </FilterField>

      <div className="grid grid-cols-2 gap-2.5">
        <FilterField label="City" htmlFor="filter-city">
          <DebouncedTextInput
            key={`city-${filters.city ?? ""}`}
            id="filter-city"
            defaultValue={filters.city ?? ""}
            onCommit={(val) => updateParams({ city: val || undefined })}
            placeholder="e.g. Nagpur"
          />
        </FilterField>
        <FilterField label="State" htmlFor="filter-state">
          <DebouncedTextInput
            key={`state-${filters.state ?? ""}`}
            id="filter-state"
            defaultValue={filters.state ?? ""}
            onCommit={(val) => updateParams({ state: val || undefined })}
            placeholder="e.g. Maharashtra"
          />
        </FilterField>
      </div>

      <FilterField
        label="Distance from plant"
        htmlFor="filter-radius"
        hint={!factoryCoords ? "Add plant coordinates on your profile to filter by radius." : undefined}
      >
        <FilterSelect
          id="filter-radius"
          value={filters.radiusKm !== undefined ? String(filters.radiusKm) : ""}
          onChange={(val) => updateParams({ radiusKm: val || undefined })}
          options={RADIUS_OPTIONS}
          disabled={!factoryCoords}
        />
      </FilterField>

      <div className="border-t border-line-soft pt-3">
        <FilterCheckbox
          id="filter-verified-only"
          checked={Boolean(filters.verifiedOnly)}
          onChange={(checked) => updateParams({ verifiedOnly: checked ? "true" : undefined })}
          label="Verified suppliers only"
        />
      </div>
    </div>
  );

  const parts = response?.data ?? [];
  const pagination = response?.pagination;

  return (
    <div className="space-y-6">
      <FactoryPageHeader
        title="Find Spare Parts"
        description="Search verified industrial spare parts by part number, machinery compatibility, supplier classification, price range and distance from your plant."
      />

      {/* Search & Sort Toolbar */}
      <div className="flex flex-col gap-3 rounded-md border border-line bg-paper-raised p-3.5 shadow-card sm:flex-row sm:items-center sm:p-4">
        <div className="relative flex-1">
          <Search
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
          />
          <DebouncedTextInput
            key={`q-${filters.q ?? ""}`}
            defaultValue={filters.q ?? ""}
            onCommit={(val) => updateParams({ q: val || undefined })}
            placeholder="Search by part name, part number (6205-2RS), brand or machinery…"
            aria-label="Search spare parts"
            className={fieldControlClass({ className: "pl-9" })}
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="w-full sm:w-52">
            <FilterSelect
              aria-label="Sort spare parts"
              value={filters.sort ?? "relevance"}
              onChange={(val) => updateParams({ sort: val })}
              options={SORT_OPTIONS}
            />
          </div>
          <Button
            variant="secondary"
            size="md"
            className="lg:hidden"
            leftIcon={<SlidersHorizontal size={14} aria-hidden="true" />}
            onClick={() => setMobileFiltersOpen(true)}
          >
            Filters
            {activeChips.length > 0 ? (
              <Badge tone="primary" size="sm" className="ml-1">
                {activeChips.length}
              </Badge>
            ) : null}
          </Button>
        </div>
      </div>

      {/* Main layout: Sticky sidebar >= lg + Results */}
      <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start">
        {/* Desktop filter sidebar */}
        <aside
          aria-label="Spare parts filters"
          className="hidden rounded-md border border-line bg-paper-raised p-4 shadow-card lg:sticky lg:top-[4.75rem] lg:block"
        >
          <div className="mb-4 flex items-center justify-between border-b border-line-soft pb-3">
            <h2 className="spec-label text-ink">Filter catalogue</h2>
            {activeChips.length > 0 ? (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-semibold text-petrol-700 hover:underline"
              >
                Reset
              </button>
            ) : null}
          </div>
          {filterSidebarContent}
        </aside>

        {/* Mobile filter drawer */}
        <Dialog.Root open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/55 data-[state=open]:animate-fade-in lg:hidden" />
            <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-[min(22rem,90vw)] flex-col border-l border-line-strong bg-paper-elevated shadow-drawer outline-none data-[state=open]:animate-drawer-in-right lg:hidden">
              <div className="flex items-center justify-between border-b border-line bg-paper-raised px-4 py-3.5">
                <Dialog.Title className="font-display text-xl font-bold text-ink">Filter catalogue</Dialog.Title>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Close filters"
                    className="inline-flex size-8 items-center justify-center rounded-sm text-ink-muted hover:bg-paper-sunk hover:text-ink"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </Dialog.Close>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-4">{filterSidebarContent}</div>
              <div className="flex items-center justify-between gap-2 border-t border-line bg-paper px-4 py-3">
                <Button variant="secondary" size="sm" onClick={clearAllFilters}>
                  Reset all
                </Button>
                <Button variant="primary" size="sm" onClick={() => setMobileFiltersOpen(false)}>
                  Apply filters
                </Button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>

        {/* Results pane */}
        <div className="min-w-0 space-y-4">
          {/* Result count & active chips */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="spec-label">
              {loading
                ? "Searching catalogue…"
                : pagination
                  ? `${formatNumber(pagination.total)} matching listing${pagination.total === 1 ? "" : "s"}`
                  : "0 listings"}
            </p>
            {activeChips.length > 0 ? (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-semibold text-petrol-700 underline-offset-4 hover:underline"
              >
                Clear all filters
              </button>
            ) : null}
          </div>

          {activeChips.length > 0 ? (
            <div className="flex flex-wrap gap-1.5" aria-label="Active filters">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onClear}
                  className="inline-flex items-center gap-1.5 rounded-xs border border-petrol-200 bg-petrol-50 px-2 py-1 text-xs font-medium text-petrol-800 transition-colors hover:border-petrol-600"
                >
                  <span>{chip.label}</span>
                  <X size={12} aria-hidden="true" />
                </button>
              ))}
            </div>
          ) : null}

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="rounded-md border border-line bg-paper-raised p-4">
                  <Skeleton className="h-28 w-full" rounded="sm" />
                  <Skeleton className="mt-4 h-4 w-3/4" />
                  <Skeleton className="mt-2 h-3 w-1/2" />
                  <Skeleton className="mt-5 h-6 w-1/3" />
                  <Skeleton className="mt-4 h-8 w-full" />
                </div>
              ))}
            </div>
          ) : error ? (
            <EmptyState
              tone="error"
              title="Could not load spare parts"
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
          ) : parts.length === 0 ? (
            <EmptyState
              eyebrow="0 matching parts"
              title="No spare parts match these filters"
              description="Try clearing the price range, expanding the distance radius, or switching industry scope to All industries."
              action={
                <Button variant="primary" size="sm" onClick={clearAllFilters}>
                  Reset all filters
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {parts.map((part) => (
                  <PartCard
                    key={part._id}
                    part={part}
                    onRequestPart={(p) => setRequestPart(p)}
                    onInspectPart={(p) => setInspectPart(p)}
                    onInspectSupplier={(s) => setInspectSupplier(s)}
                  />
                ))}
              </div>

              {pagination ? (
                <Pagination
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  totalItems={pagination.total}
                  pageSize={pagination.limit}
                  itemLabel="parts"
                  onPageChange={(nextPage) => updateParams({ page: String(nextPage) }, false)}
                  hideOnSinglePage
                />
              ) : null}
            </>
          )}
        </div>
      </div>

      {/* Spec Sheet Inspection Modal */}
      <PartQuickModal
        part={inspectPart}
        open={Boolean(inspectPart)}
        onOpenChange={(open) => {
          if (!open) setInspectPart(null);
        }}
        onRequestPart={(p) => setRequestPart(p)}
        onInspectSupplier={(s) => setInspectSupplier(s)}
      />

      {/* Procurement Request Modal */}
      <RequestModal
        part={requestPart}
        open={Boolean(requestPart)}
        onOpenChange={(open) => {
          if (!open) setRequestPart(null);
        }}
      />

      {/* Supplier Quick-View Drawer */}
      <SupplierQuickDrawer
        supplier={inspectSupplier}
        open={Boolean(inspectSupplier)}
        onOpenChange={(open) => {
          if (!open) setInspectSupplier(null);
        }}
        isSaved={inspectSupplier ? savedIds.has(inspectSupplier._id) : false}
        onToggleSave={handleToggleSaveSupplier}
        savePending={inspectSupplier ? savePendingId === inspectSupplier._id : false}
        onRequestPart={(p) => {
          setInspectSupplier(null);
          setRequestPart(p);
        }}
      />
    </div>
  );
}
