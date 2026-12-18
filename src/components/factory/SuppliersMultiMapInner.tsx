"use client";

import * as React from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";

import "leaflet/dist/leaflet.css";

import { SUPPLIER_TYPE_BY_CODE } from "@/constants/supplierTypes";
import { formatDistance } from "@/lib/formatters";
import { type LatLng } from "@/lib/geo";
import type { SupplierProfile } from "@/types";

export interface MappedSupplier {
  supplier: SupplierProfile;
  coords: LatLng;
}

export interface SuppliersMultiMapInnerProps {
  suppliers: readonly MappedSupplier[];
  factoryCoords?: LatLng | null;
  factoryName?: string;
  selectedId?: string | null;
  onSelectSupplier?: (supplier: SupplierProfile) => void;
}

function createSupplierPin(active: boolean, isVerified: boolean): L.DivIcon {
  const pin = document.createElement("div");
  pin.style.width = active ? "32px" : "26px";
  pin.style.height = active ? "32px" : "26px";
  pin.style.borderRadius = "50% 50% 50% 0";
  pin.style.transform = "rotate(-45deg)";
  pin.style.background = active ? "#c9420b" : isVerified ? "#0f5557" : "#586567";
  pin.style.border = "2px solid #fbf9f4";
  pin.style.boxShadow = "0 2px 6px rgb(20 26 28 / 0.35)";
  pin.style.display = "flex";
  pin.style.alignItems = "center";
  pin.style.justifyContent = "center";

  const dot = document.createElement("span");
  dot.style.width = active ? "10px" : "8px";
  dot.style.height = active ? "10px" : "8px";
  dot.style.borderRadius = "50%";
  dot.style.background = "#fbf9f4";
  pin.appendChild(dot);

  const size = active ? 32 : 26;
  return L.divIcon({
    className: "",
    html: pin,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size + 2],
  });
}

function createFactoryPin(): L.DivIcon {
  const badge = document.createElement("div");
  badge.style.width = "24px";
  badge.style.height = "24px";
  badge.style.borderRadius = "4px";
  badge.style.background = "#141a1c";
  badge.style.border = "2px solid #fbf9f4";
  badge.style.boxShadow = "0 2px 6px rgb(20 26 28 / 0.4)";
  badge.style.display = "flex";
  badge.style.alignItems = "center";
  badge.style.justifyContent = "center";
  badge.style.color = "#fbf9f4";
  badge.style.fontFamily = "monospace";
  badge.style.fontSize = "11px";
  badge.style.fontWeight = "700";
  badge.textContent = "F";

  return L.divIcon({
    className: "",
    html: badge,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -14],
  });
}

function FitBoundsHelper({
  points,
  selectedCoords,
}: {
  points: readonly LatLng[];
  selectedCoords: LatLng | null;
}) {
  const map = useMap();

  React.useEffect(() => {
    if (selectedCoords) {
      map.setView([selectedCoords.lat, selectedCoords.lng], Math.max(map.getZoom(), 11), {
        animate: true,
      });
      return;
    }
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 12);
      return;
    }
    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
  }, [map, points, selectedCoords]);

  return null;
}

export default function SuppliersMultiMapInner({
  suppliers,
  factoryCoords,
  factoryName = "Your plant",
  selectedId,
  onSelectSupplier,
}: SuppliersMultiMapInnerProps) {
  const allPoints = React.useMemo(() => {
    const pts = suppliers.map((item) => item.coords);
    if (factoryCoords) pts.push(factoryCoords);
    return pts;
  }, [suppliers, factoryCoords]);

  const initialCenter: [number, number] = React.useMemo(() => {
    if (factoryCoords) return [factoryCoords.lat, factoryCoords.lng];
    if (suppliers[0]) return [suppliers[0].coords.lat, suppliers[0].coords.lng];
    return [21.1458, 79.0882];
  }, [factoryCoords, suppliers]);

  const selectedCoords = React.useMemo(() => {
    if (!selectedId) return null;
    return suppliers.find((s) => s.supplier._id === selectedId)?.coords ?? null;
  }, [selectedId, suppliers]);

  const factoryIcon = React.useMemo(() => createFactoryPin(), []);
  const defaultPin = React.useMemo(() => createSupplierPin(false, true), []);
  const unverifiedPin = React.useMemo(() => createSupplierPin(false, false), []);
  const activePin = React.useMemo(() => createSupplierPin(true, true), []);

  return (
    <MapContainer
      center={initialCenter}
      zoom={6}
      scrollWheelZoom={false}
      className="h-full w-full"
      attributionControl
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <FitBoundsHelper points={allPoints} selectedCoords={selectedCoords} />

      {factoryCoords ? (
        <Marker position={[factoryCoords.lat, factoryCoords.lng]} icon={factoryIcon}>
          <Popup>
            <strong>{factoryName}</strong>
            <br />
            Factory origin
          </Popup>
        </Marker>
      ) : null}

      {suppliers.map(({ supplier, coords }) => {
        const active = supplier._id === selectedId;
        const icon = active
          ? activePin
          : supplier.verificationStatus === "verified"
            ? defaultPin
            : unverifiedPin;
        const typeMeta = SUPPLIER_TYPE_BY_CODE[supplier.supplierType];

        return (
          <Marker
            key={supplier._id}
            position={[coords.lat, coords.lng]}
            icon={icon}
            eventHandlers={{
              click: () => onSelectSupplier?.(supplier),
            }}
          >
            <Popup>
              <div className="space-y-1">
                <strong className="block text-xs font-semibold">{supplier.businessName}</strong>
                <span className="block text-[11px] text-neutral-600">{typeMeta?.shortLabel}</span>
                <span className="block text-[11px]">
                  {[supplier.city, supplier.state].filter(Boolean).join(", ")}
                  {typeof supplier.distanceKm === "number" ? ` · ${formatDistance(supplier.distanceKm)}` : ""}
                </span>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
