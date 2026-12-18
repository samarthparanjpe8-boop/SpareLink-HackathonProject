"use client";

import * as React from "react";
import Link from "next/link";
import { Bookmark, BookmarkCheck, Building2, RefreshCw, Search } from "lucide-react";

import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { useToast } from "@/components/common/Toast";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { FilterSelect, type SelectOption } from "@/components/public/FilterControls";
import { SupplierCard } from "@/components/suppliers/SupplierCard";
import { FACTORY_ROUTES } from "@/constants/routes";
import { SUPPLIER_TYPES } from "@/constants/supplierTypes";
import { listDemoSavedSuppliers, toggleDemoSavedSupplier } from "@/lib/demoFactoryData";
import { getErrorMessage, isAbortError } from "@/lib/errors";
import { formatDate, formatNumber } from "@/lib/formatters";
import { useAuth } from "@/providers/AuthProvider";
import { useIndustry } from "@/providers/IndustryProvider";
import { factoryService } from "@/services";
import type { PartView, SavedSupplierView, SupplierProfile, SupplierType } from "@/types";

import { FactoryPageHeader } from "./FactoryPageHeader";
import { RequestModal } from "./RequestModal";
import { SupplierQuickDrawer } from "./SupplierQuickDrawer";

/**
 * Saved Suppliers page (section 7.1 / 7.3): manages the factory's bookmarked
 * suppliers with instant search, type/industry filtering, profile drawer
 * inspection and one-click removal.
 */
export function SavedSuppliersPage() {
  const { isDemo } = useAuth();
  const { activeIndustryId } = useIndustry();
  const { toast } = useToast();

  const [savedList, setSavedList] = React.useState<SavedSupplierView[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [reloadKey, setReloadKey] = React.useState(0);

  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState<SupplierType | "">("");
  const [scopeToActiveIndustry, setScopeToActiveIndustry] = React.useState(false);

  const [pendingId, setPendingId] = React.useState<string | null>(null);
  const [inspectSupplier, setInspectSupplier] = React.useState<SupplierProfile | null>(null);
  const [requestPart, setRequestPart] = React.useState<PartView | null>(null);

  React.useEffect(() => {
    if (isDemo) {
      queueMicrotask(() => {
        setSavedList(listDemoSavedSuppliers());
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

    factoryService
      .listSavedSuppliers({ signal: controller.signal })
      .then((items) => {
        if (cancelled) return;
        setSavedList(items ?? []);
        setLoading(false);
      })
      .catch((caught) => {
        if (cancelled || isAbortError(caught)) return;
        setError(getErrorMessage(caught, "Could not load saved suppliers."));
        setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isDemo, reloadKey]);

  const handleToggleSave = async (supplier: SupplierProfile) => {
    const isCurrentlySaved = savedList.some((item) => item.supplierId === supplier._id);
    setPendingId(supplier._id);
    try {
      if (isDemo) {
        toggleDemoSavedSupplier(supplier._id, !isCurrentlySaved);
        setSavedList(listDemoSavedSuppliers());
      } else if (isCurrentlySaved) {
        await factoryService.unsaveSupplier(supplier._id);
        setSavedList((prev) => prev.filter((item) => item.supplierId !== supplier._id));
      } else {
        const added = await factoryService.saveSupplier(supplier._id);
        setSavedList((prev) => [added, ...prev]);
      }

      toast({
        tone: "info",
        title: isCurrentlySaved ? "Supplier removed from shortlist" : "Supplier saved",
        description: supplier.businessName,
      });
    } catch (caught) {
      toast({
        tone: "error",
        title: "Could not update saved supplier",
        description: getErrorMessage(caught),
      });
    } finally {
      setPendingId(null);
    }
  };

  const supplierTypeOptions = React.useMemo<SelectOption[]>(() => {
    return [
      { value: "", label: "All supplier types" },
      ...SUPPLIER_TYPES.map((t) => ({ value: t.code, label: t.shortLabel })),
    ];
  }, []);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return savedList.filter((entry) => {
      const sup = entry.supplier;
      if (typeFilter && sup.supplierType !== typeFilter) return false;
      if (
        scopeToActiveIndustry &&
        activeIndustryId &&
        !sup.industriesServed.some((ind) => ind._id === activeIndustryId)
      ) {
        return false;
      }
      if (q) {
        const hay = [
          sup.businessName,
          sup.city,
          sup.state,
          ...sup.brandsSupported,
          ...sup.componentCategories,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [savedList, search, typeFilter, scopeToActiveIndustry, activeIndustryId]);

  const savedSet = React.useMemo(() => new Set(savedList.map((s) => s.supplierId)), [savedList]);

  return (
    <div className="space-y-6">
      <FactoryPageHeader
        title="Saved Suppliers"
        description="Your shortlisted spare-part suppliers for repeat sourcing and emergency breakdowns."
        actions={
          <Button asChild variant="secondary" size="sm">
            <Link href={FACTORY_ROUTES.suppliers}>
              <Building2 size={14} aria-hidden="true" />
              Browse supplier directory
            </Link>
          </Button>
        }
      />

      {!loading && !error && savedList.length > 0 ? (
        <section
          aria-label="Filter saved suppliers"
          className="flex flex-col gap-3 rounded-md border border-line bg-paper-raised p-4 shadow-card sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter saved suppliers by name, brand, category or city…"
              aria-label="Filter saved suppliers"
              className={fieldControlClass({ className: "pl-9" })}
            />
          </div>

          <div className="w-full sm:w-52">
            <FilterSelect
              aria-label="Filter by supplier type"
              value={typeFilter}
              onChange={(val) => setTypeFilter((val as SupplierType) || "")}
              options={supplierTypeOptions}
            />
          </div>

          {activeIndustryId ? (
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={scopeToActiveIndustry}
                onChange={(e) => setScopeToActiveIndustry(e.target.checked)}
                className="size-4 rounded-xs border-line-strong"
              />
              <span>Active industry only</span>
            </label>
          ) : null}

          <span className="spec-label shrink-0">{formatNumber(filtered.length)} saved</span>
        </section>
      ) : null}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((idx) => (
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
          title="Could not load saved suppliers"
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
      ) : savedList.length === 0 ? (
        <EmptyState
          eyebrow="0 saved suppliers"
          icon={Bookmark}
          title="No suppliers shortlisted yet"
          description="Bookmark verified OEMs, authorised dealers and regional stockists in the Suppliers directory to reach them quickly during line stoppages."
          action={
            <Button asChild size="sm">
              <Link href={FACTORY_ROUTES.suppliers}>Explore suppliers</Link>
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          eyebrow="0 matches"
          title="No saved suppliers match your search"
          description="Clear the search text or type filter to see all shortlisted suppliers."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearch("");
                setTypeFilter("");
                setScopeToActiveIndustry(false);
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((entry) => {
            const sup = entry.supplier;
            const pending = pendingId === sup._id;
            return (
              <SupplierCard
                key={entry._id}
                supplier={sup}
                onInspect={(s) => setInspectSupplier(s)}
                headerAction={
                  <Button
                    variant="secondary"
                    size="icon-sm"
                    loading={pending}
                    aria-label={`Remove ${sup.businessName} from saved suppliers`}
                    onClick={() => void handleToggleSave(sup)}
                    className="border-petrol-300 bg-petrol-50 text-petrol-700"
                  >
                    <BookmarkCheck size={15} aria-hidden="true" />
                  </Button>
                }
                footerExtra={
                  <span className="spec-label">Saved {formatDate(entry.createdAt)}</span>
                }
              />
            );
          })}
        </div>
      )}

      <SupplierQuickDrawer
        supplier={inspectSupplier}
        open={Boolean(inspectSupplier)}
        onOpenChange={(open) => {
          if (!open) setInspectSupplier(null);
        }}
        isSaved={inspectSupplier ? savedSet.has(inspectSupplier._id) : false}
        onToggleSave={(s) => void handleToggleSave(s)}
        savePending={inspectSupplier ? pendingId === inspectSupplier._id : false}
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
