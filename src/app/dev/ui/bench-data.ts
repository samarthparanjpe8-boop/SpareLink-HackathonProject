/**
 * UI-only sample values for the /dev/ui bench. These are NOT backend data and
 * are never imported by application pages.
 */

import type { BadgeTone } from "@/components/common";
import type {
  AvailabilityStatus,
  PartCondition,
  SupplierType,
  TransactionStatus,
  VerificationStatus,
} from "@/types";

export const BADGE_TONES: readonly { tone: BadgeTone; label: string }[] = [
  { tone: "neutral", label: "Neutral" },
  { tone: "primary", label: "Primary" },
  { tone: "oem", label: "OEM Supplier" },
  { tone: "verified", label: "Verified" },
  { tone: "info", label: "Info" },
  { tone: "danger", label: "Danger" },
  { tone: "amber", label: "Refurbished" },
  { tone: "signal", label: "Low stock" },
  { tone: "muted", label: "Muted" },
  { tone: "outline", label: "Outline" },
];

export const VERIFICATION_STATUSES: readonly VerificationStatus[] = [
  "unverified",
  "pending",
  "verified",
  "rejected",
];

export const AVAILABILITY_STATUSES: readonly AvailabilityStatus[] = [
  "in_stock",
  "low_stock",
  "out_of_stock",
  "made_to_order",
];

export const TRANSACTION_STATUSES: readonly TransactionStatus[] = [
  "confirmed",
  "processing",
  "completed",
  "cancelled",
];

export const MODAL_SPECS: readonly { label: string; value: string }[] = [
  { label: "Bore", value: "25 mm" },
  { label: "Outer Ø", value: "52 mm" },
  { label: "Width", value: "15 mm" },
  { label: "Seal", value: "2RS" },
];

export interface SamplePart {
  id: string;
  name: string;
  partNumber: string;
  supplier: string;
  supplierType: SupplierType;
  location: string;
  category: string;
  condition: PartCondition;
  availability: AvailabilityStatus;
  quantity: number;
  price: number;
}

export const SAMPLE_PARTS: readonly SamplePart[] = [
  {
    id: "sample-01",
    name: "Deep Groove Ball Bearing 6205-2RS",
    partNumber: "SKF 6205-2RS",
    supplier: "Vidarbha Bearing & Power Transmission",
    supplierType: "authorised_dealer",
    location: "Nagpur, Maharashtra",
    category: "Bearings",
    condition: "new",
    availability: "in_stock",
    quantity: 142,
    price: 1240,
  },
  {
    id: "sample-02",
    name: "Conveyor Belt 600 mm · 3 Ply EP",
    partNumber: "Fenner 3P-600",
    supplier: "Kaveri Industrial Belts",
    supplierType: "industrial_distributor",
    location: "Coimbatore, Tamil Nadu",
    category: "Conveyor belts",
    condition: "new",
    availability: "low_stock",
    quantity: 3,
    price: 8650,
  },
  {
    id: "sample-03",
    name: "Refurbished Centrifugal Pump Casing 50 mm",
    partNumber: "KSB RC-50 (Recond.)",
    supplier: "Sahyadri Reconditioned Spares",
    supplierType: "refurbished_used",
    location: "Pune, Maharashtra",
    category: "Pumps",
    condition: "refurbished",
    availability: "in_stock",
    quantity: 2,
    price: 18400,
  },
  {
    id: "sample-04",
    name: "Hydraulic Cylinder Seal Kit 63 mm Bore",
    partNumber: "Hallite HK-63",
    supplier: "Deccan Seals & Hydraulics",
    supplierType: "industry_specialised",
    location: "Hyderabad, Telangana",
    category: "Seals",
    condition: "new",
    availability: "made_to_order",
    quantity: 0,
    price: 3250,
  },
  {
    id: "sample-05",
    name: "IE3 Industrial Motor 7.5 kW · 4 Pole",
    partNumber: "Crompton 7.5KW-4P-IE3",
    supplier: "Bharat Power Drives",
    supplierType: "oem_supplier",
    location: "Rajkot, Gujarat",
    category: "Industrial motors",
    condition: "new",
    availability: "in_stock",
    quantity: 11,
    price: 46300,
  },
  {
    id: "sample-06",
    name: "Used Worm Gearbox Ratio 20:1",
    partNumber: "Elecon UW-20 (Used)",
    supplier: "Ludhiana General Spares",
    supplierType: "general_dealer",
    location: "Ludhiana, Punjab",
    category: "Gearboxes",
    condition: "used",
    availability: "in_stock",
    quantity: 1,
    price: 21500,
  },
];

export const TABLE_PAGE_SIZE = 4;
export const PAGINATION_PAGE_SIZE = 10;
export const PAGINATION_TOTAL_ITEMS = 142;
export const PAGINATION_TOTAL_PAGES = 15;
