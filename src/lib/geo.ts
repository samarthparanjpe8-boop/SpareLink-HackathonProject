import type { GeoPoint } from "@/types";

export interface LatLng {
  lat: number;
  lng: number;
}

/**
 * Reads a GeoJSON Point ([longitude, latitude]) into Leaflet's { lat, lng }.
 *
 * Coordinate integrity (section 18): this only ever returns coordinates that
 * the API supplied on the record. Missing, malformed or null-island values
 * return null so the UI can show an explicit "location not provided" state
 * rather than inventing a pin.
 */
export function latLngFromGeoPoint(location: GeoPoint | null | undefined): LatLng | null {
  const coordinates = location?.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length !== 2) return null;
  const [lng, lat] = coordinates;
  if (typeof lng !== "number" || typeof lat !== "number") return null;
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  if (lng === 0 && lat === 0) return null;
  return { lat, lng };
}

/** OpenStreetMap directions link for a supplier's actual pinned coordinates. */
export function osmDirectionsUrl({ lat, lng }: LatLng): string {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=15/${lat}/${lng}`;
}
