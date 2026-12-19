"use client";
import * as React from "react";
import dynamic from "next/dynamic";
import { MapPin } from "lucide-react";
const SupplierLocationMapInner = dynamic(() => import("./SupplierLocationMapInner"), {
    ssr: false,
    loading: () => (<div className="flex h-full w-full items-center justify-center bg-paper-sunk">
      <span className="spec-label animate-skeleton">Loading map…</span>
    </div>),
});
/**
 * Embedded supplier location map. Expects validated coordinates from
 * `latLngFromGeoPoint`; callers render their own "not provided" state when
 * the record has no usable coordinates (section 18).
 */
export function SupplierLocationMap({ lat, lng, name, addressLine, className }) {
    return (<div className={className ??
            "h-60 w-full overflow-hidden rounded-md border border-line bg-paper-sunk [&_.leaflet-container]:font-sans [&_.leaflet-popup-content]:text-xs"}>
      <SupplierLocationMapInner lat={lat} lng={lng} name={name} addressLine={addressLine}/>
    </div>);
}
/** Shown when a supplier record carries no usable coordinates. */
export function SupplierMapUnavailable({ className }) {
    return (<div className={className ??
            "blueprint-grid flex h-40 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-line-strong bg-paper px-6 text-center"}>
      <MapPin size={18} aria-hidden="true" className="text-ink-faint"/>
      <p className="text-sm font-medium text-ink-secondary">Map location not provided</p>
      <p className="max-w-xs text-xs text-ink-muted">
        This supplier has not pinned coordinates on SpareLink yet. Use the full address above.
      </p>
    </div>);
}
