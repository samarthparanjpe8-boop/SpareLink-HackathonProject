import type { SupplierType } from "@/types";

export interface SupplierTypeMeta {
  code: SupplierType;
  label: string;
  /** Compact label for dense table cells and badges. */
  shortLabel: string;
  description: string;
  /** Lucide icon key. */
  icon: string;
  /** True for the dealer type that always carries an amber badge. */
  isRefurbishedDealer: boolean;
}

/** The 8 canonical supplier classifications (section 4.1). */
export const SUPPLIER_TYPES: readonly SupplierTypeMeta[] = [
  {
    code: "general_dealer",
    label: "General Industrial Spare-Part Dealer",
    shortLabel: "General Dealer",
    description:
      "Sells cross-category industrial components such as bearings, fasteners, motors and belts.",
    icon: "Store",
    isRefurbishedDealer: false,
  },
  {
    code: "industry_specialised",
    label: "Industry-Specialised Supplier",
    shortLabel: "Industry Specialist",
    description:
      "Deep catalogue focused on one or two verticals, such as agro milling spares or pharma cleanroom spares.",
    icon: "Target",
    isRefurbishedDealer: false,
  },
  {
    code: "oem_supplier",
    label: "OEM Supplier",
    shortLabel: "OEM Supplier",
    description: "Supplies genuine Original Equipment Manufacturer parts. Carries an OEM badge.",
    icon: "BadgeCheck",
    isRefurbishedDealer: false,
  },
  {
    code: "industrial_distributor",
    label: "Industrial Distributor",
    shortLabel: "Industrial Distributor",
    description:
      "Multi-brand stockist distributing components from multiple global and regional manufacturers.",
    icon: "Boxes",
    isRefurbishedDealer: false,
  },
  {
    code: "authorised_dealer",
    label: "Authorised Dealer",
    shortLabel: "Authorised Dealer",
    description: "Carries documented brand authorisation from specific manufacturers.",
    icon: "ShieldCheck",
    isRefurbishedDealer: false,
  },
  {
    code: "repair_maintenance",
    label: "Repair & Maintenance Provider",
    shortLabel: "Repair & Maintenance",
    description:
      "Offers machinery repair, component replacement, servicing and on-site installation.",
    icon: "Wrench",
    isRefurbishedDealer: false,
  },
  {
    code: "refurbished_used",
    label: "Refurbished & Used Spare-Part Dealer",
    shortLabel: "Refurbished & Used Dealer",
    description:
      "Supplies reconditioned or used parts. Every listing from this type carries an amber Refurbished or Used badge.",
    icon: "Recycle",
    isRefurbishedDealer: true,
  },
  {
    code: "custom_manufacturing",
    label: "Custom Manufacturing Supplier",
    shortLabel: "Custom Manufacturing",
    description:
      "Capabilities in CNC machining, custom fabrication, reverse engineering and bespoke parts.",
    icon: "Cog",
    isRefurbishedDealer: false,
  },
] as const;

export const SUPPLIER_TYPE_BY_CODE: Readonly<Record<SupplierType, SupplierTypeMeta>> =
  Object.fromEntries(SUPPLIER_TYPES.map((type) => [type.code, type])) as Record<
    SupplierType,
    SupplierTypeMeta
  >;

export const SUPPLIER_TYPE_CODES: readonly SupplierType[] = SUPPLIER_TYPES.map((t) => t.code);

/** Services a supplier can offer (section 4.2, Step 2). */
export const SUPPLIER_SERVICES: readonly string[] = [
  "Supply",
  "Installation",
  "Repair",
  "Custom Machining",
  "Emergency Dispatch",
  "AMC",
] as const;

/** Verification status display metadata (section 4.3). */
export const VERIFICATION_META = {
  unverified: { label: "Unverified", tone: "neutral" },
  pending: { label: "Verification pending", tone: "info" },
  verified: { label: "Verified", tone: "verified" },
  rejected: { label: "Verification rejected", tone: "danger" },
} as const;
