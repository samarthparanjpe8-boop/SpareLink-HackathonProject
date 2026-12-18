"use client";

import * as React from "react";
import { Dialog } from "radix-ui";
import { Bookmark, BookmarkCheck, ExternalLink, MapPin, Send, X } from "lucide-react";

import { SupplierTypeBadge, VerificationBadge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { SupplierLocationMap, SupplierMapUnavailable } from "@/components/suppliers/SupplierLocationMap";
import { industryShortName } from "@/constants/industries";
import { getDemoSupplierDetail } from "@/lib/demoFactoryData";
import { getErrorMessage, isAbortError } from "@/lib/errors";
import { formatDistance, formatMoney } from "@/lib/formatters";
import { latLngFromGeoPoint, osmDirectionsUrl } from "@/lib/geo";
import { cn, initials } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import * as supplierService from "@/services/supplier.service";
import type { PartView, SupplierProfile } from "@/types";

export interface SupplierQuickDrawerProps {
  supplier: SupplierProfile | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSaved: boolean;
  onToggleSave: (supplier: SupplierProfile) => void;
  savePending?: boolean;
  onRequestPart?: (part: PartView) => void;
}

/**
 * Right slide-over drawer displaying a supplier's full profile, verified
 * coordinates map, services/brands, and active catalogue listings with a
 * direct Request action.
 */
export function SupplierQuickDrawer({
  supplier,
  open,
  onOpenChange,
  isSaved,
  onToggleSave,
  savePending = false,
  onRequestPart,
}: SupplierQuickDrawerProps) {
  const { isDemo } = useAuth();
  const [listings, setListings] = React.useState<PartView[]>([]);
  const [loadingListings, setLoadingListings] = React.useState(false);
  const [listingsError, setListingsError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open || !supplier) return;
    if (isDemo) {
      const detail = getDemoSupplierDetail(supplier._id);
      queueMicrotask(() => {
        setListings(detail?.listings ?? []);
        setListingsError(null);
        setLoadingListings(false);
      });
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        setLoadingListings(true);
        setListingsError(null);
      }
    });

    supplierService
      .getSupplier(supplier._id, { page: 1, limit: 8 }, { signal: controller.signal })
      .then((res) => {
        if (cancelled) return;
        setListings(res.listings ?? []);
        setLoadingListings(false);
      })
      .catch((error) => {
        if (cancelled || isAbortError(error)) return;
        setListingsError(getErrorMessage(error, "Could not load supplier listings."));
        setLoadingListings(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [open, supplier, isDemo]);

  const coords = supplier ? latLngFromGeoPoint(supplier.location) : null;
  const addressLine = supplier
    ? [supplier.address, supplier.city, supplier.state, supplier.pinCode].filter(Boolean).join(", ")
    : "";

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/55 data-[state=open]:animate-fade-in" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col border-l border-line-strong bg-paper-elevated shadow-drawer outline-none data-[state=open]:animate-drawer-in-right">
          {supplier ? (
            <>
              <header className="flex shrink-0 items-start justify-between gap-4 border-b border-line bg-paper-raised px-5 py-4 sm:px-6">
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-petrol-800 font-display text-lg font-bold text-paper-raised"
                  >
                    {initials(supplier.businessName)}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <SupplierTypeBadge type={supplier.supplierType} compact />
                      <VerificationBadge status={supplier.verificationStatus} />
                    </div>
                    <Dialog.Title className="mt-1.5 font-display text-2xl font-bold leading-tight text-ink">
                      {supplier.businessName}
                    </Dialog.Title>
                    <Dialog.Description className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                      <MapPin size={12} aria-hidden="true" className="shrink-0" />
                      <span>
                        {[supplier.city, supplier.state].filter(Boolean).join(", ")}
                        {typeof supplier.distanceKm === "number"
                          ? ` · ${formatDistance(supplier.distanceKm)}`
                          : ""}
                      </span>
                    </Dialog.Description>
                  </div>
                </div>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Close supplier drawer"
                    className="-mr-1 inline-flex size-8 shrink-0 items-center justify-center rounded-sm border border-transparent text-ink-muted transition-colors hover:border-line hover:bg-paper-sunk hover:text-ink"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </Dialog.Close>
              </header>

              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant={isSaved ? "secondary" : "primary"}
                    size="sm"
                    loading={savePending}
                    leftIcon={
                      isSaved ? (
                        <BookmarkCheck size={14} aria-hidden="true" className="text-petrol-700" />
                      ) : (
                        <Bookmark size={14} aria-hidden="true" />
                      )
                    }
                    onClick={() => onToggleSave(supplier)}
                  >
                    {isSaved ? "Saved supplier" : "Save supplier"}
                  </Button>
                  {coords ? (
                    <Button asChild variant="secondary" size="sm">
                      <a href={osmDirectionsUrl(coords)} target="_blank" rel="noopener noreferrer">
                        OpenStreetMap
                        <ExternalLink size={13} aria-hidden="true" />
                      </a>
                    </Button>
                  ) : null}
                </div>

                {supplier.description ? (
                  <p className="text-sm leading-relaxed text-ink-secondary">{supplier.description}</p>
                ) : null}

                {/* Address & Location Map */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="spec-label">Location</p>
                    {supplier.gstNumber ? (
                      <span className="part-number text-2xs text-ink-muted">GSTIN {supplier.gstNumber}</span>
                    ) : null}
                  </div>
                  <p className="text-xs text-ink-secondary">{addressLine}</p>
                  {coords ? (
                    <SupplierLocationMap
                      lat={coords.lat}
                      lng={coords.lng}
                      name={supplier.businessName}
                      addressLine={addressLine}
                      className="h-48 w-full overflow-hidden rounded-md border border-line bg-paper-sunk [&_.leaflet-container]:font-sans [&_.leaflet-popup-content]:text-xs"
                    />
                  ) : (
                    <SupplierMapUnavailable />
                  )}
                </div>

                {/* Capabilities grid */}
                <dl className="grid gap-3 rounded-md border border-line bg-paper p-4 text-xs sm:grid-cols-2">
                  {supplier.industriesServed.length > 0 ? (
                    <div className="sm:col-span-2">
                      <dt className="spec-label">Industries served</dt>
                      <dd className="mt-1.5 flex flex-wrap gap-1.5">
                        {supplier.industriesServed.map((ind) => (
                          <span
                            key={ind._id}
                            className="rounded-xs border border-line bg-paper-raised px-2 py-0.5 text-ink-secondary"
                          >
                            {industryShortName(ind)}
                          </span>
                        ))}
                      </dd>
                    </div>
                  ) : null}
                  {supplier.brandsSupported.length > 0 ? (
                    <div>
                      <dt className="spec-label">Brands supported</dt>
                      <dd className="mt-1 text-ink-secondary">{supplier.brandsSupported.join(", ")}</dd>
                    </div>
                  ) : null}
                  {supplier.servicesOffered.length > 0 ? (
                    <div>
                      <dt className="spec-label">Services offered</dt>
                      <dd className="mt-1 text-ink-secondary">{supplier.servicesOffered.join(", ")}</dd>
                    </div>
                  ) : null}
                  {supplier.componentCategories.length > 0 ? (
                    <div className="sm:col-span-2">
                      <dt className="spec-label">Component categories</dt>
                      <dd className="mt-1 text-ink-secondary">{supplier.componentCategories.join(", ")}</dd>
                    </div>
                  ) : null}
                </dl>

                {/* Active parts from this supplier */}
                <div>
                  <p className="spec-label mb-2.5">Active catalogue listings ({listings.length})</p>
                  {loadingListings ? (
                    <div className="space-y-2">
                      <Skeleton className="h-16 w-full" />
                      <Skeleton className="h-16 w-full" />
                    </div>
                  ) : listingsError ? (
                    <p className="rounded-md border border-danger-line bg-danger-soft px-3 py-2 text-xs text-danger">
                      {listingsError}
                    </p>
                  ) : listings.length === 0 ? (
                    <p className="rounded-md border border-dashed border-line-strong bg-paper px-3.5 py-4 text-xs text-ink-muted">
                      No active spare-part listings returned for this supplier yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-line-soft overflow-hidden rounded-md border border-line bg-paper-raised">
                      {listings.map((part) => {
                        const outOfStock = part.availabilityStatus === "out_of_stock";
                        return (
                          <li key={part._id} className="flex items-center justify-between gap-3 px-3.5 py-3">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-ink">{part.name}</p>
                              <p className="part-number mt-0.5 text-2xs text-ink-muted">
                                {part.partNumber} · {formatMoney(part.price, part.currency)} / unit · MOQ{" "}
                                {part.minimumOrderQuantity}
                              </p>
                            </div>
                            {onRequestPart ? (
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={outOfStock}
                                className={cn("shrink-0")}
                                leftIcon={<Send size={12} aria-hidden="true" />}
                                onClick={() => onRequestPart(part)}
                              >
                                {outOfStock ? "Out" : "Request"}
                              </Button>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
