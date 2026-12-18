"use client";

import * as React from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";

import "leaflet/dist/leaflet.css";

export interface SupplierLocationMapInnerProps {
  lat: number;
  lng: number;
  name: string;
  addressLine: string;
}

/** Petrol teardrop pin built from DOM nodes — no image asset requests. */
function createPinIcon(): L.DivIcon {
  const pin = document.createElement("div");
  pin.style.width = "28px";
  pin.style.height = "28px";
  pin.style.borderRadius = "50% 50% 50% 0";
  pin.style.transform = "rotate(-45deg)";
  pin.style.background = "#0f5557";
  pin.style.border = "2px solid #fbf9f4";
  pin.style.boxShadow = "0 2px 6px rgb(20 26 28 / 0.35)";
  pin.style.display = "flex";
  pin.style.alignItems = "center";
  pin.style.justifyContent = "center";

  const dot = document.createElement("span");
  dot.style.width = "9px";
  dot.style.height = "9px";
  dot.style.borderRadius = "50%";
  dot.style.background = "#fbf9f4";
  pin.appendChild(dot);

  return L.divIcon({
    className: "",
    html: pin,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -26],
  });
}

/**
 * Leaflet + OpenStreetMap pin for the supplier's API-supplied coordinates
 * (loaded client-side only via next/dynamic with ssr: false).
 */
export default function SupplierLocationMapInner({
  lat,
  lng,
  name,
  addressLine,
}: SupplierLocationMapInnerProps) {
  const icon = React.useMemo(() => createPinIcon(), []);

  return (
    <MapContainer
      key={`${lat},${lng}`}
      center={[lat, lng]}
      zoom={14}
      scrollWheelZoom={false}
      className="h-full w-full"
      attributionControl
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <Marker position={[lat, lng]} icon={icon}>
        <Popup>
          <strong>{name}</strong>
          <br />
          {addressLine}
        </Popup>
      </Marker>
    </MapContainer>
  );
}
