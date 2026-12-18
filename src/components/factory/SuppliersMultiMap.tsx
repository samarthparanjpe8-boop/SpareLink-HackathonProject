"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { MapPin } from "lucide-react";

import type { MappedSupplier, SuppliersMultiMapInnerProps } from "./SuppliersMultiMapInner";

const SuppliersMultiMapInner = dynamic(() => import("./SuppliersMultiMapInner"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-paper-sunk">
      <span className="spec-label animate-skeleton">Loading supplier map…</span>
    </div>
  ),
});

export type { MappedSupplier };

export function SuppliersMultiMap({
  suppliers,
  factoryCoords,
  factoryName,
  selectedId,
  onSelectSupplier,
  className,
}: SuppliersMultiMapInnerProps & { className?: string }) {
  if (suppliers.length === 0) {
    return (
      <div
        className={
          className ??
          "blueprint-grid flex h-[28rem] flex-col items-center justify-center gap-2 rounded-md border border-dashed border-line-strong bg-paper px-6 text-center"
        }
      >
        <MapPin size={20} aria-hidden="true" className="text-ink-faint" />
        <p className="text-sm font-semibold text-ink-secondary">No mappable supplier coordinates in this view</p>
        <p className="max-w-sm text-xs text-ink-muted">
          None of the suppliers matching your current filters carry verified latitude/longitude pins yet. Switch to grid view to inspect full addresses.
        </p>
      </div>
    );
  }

  return (
    <div
      className={
        className ??
        "h-[28rem] w-full overflow-hidden rounded-md border border-line bg-paper-sunk [&_.leaflet-container]:font-sans [&_.leaflet-popup-content]:text-xs"
      }
    >
      <SuppliersMultiMapInner
        suppliers={suppliers}
        factoryCoords={factoryCoords}
        factoryName={factoryName}
        selectedId={selectedId}
        onSelectSupplier={onSelectSupplier}
      />
    </div>
  );
}
