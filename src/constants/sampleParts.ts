import type {
  AvailabilityStatus,
  PartCondition,
  SupplierType,
  VerificationStatus,
} from "@/types";

/**
 * Sample listings used ONLY inside the landing-page product previews (hero
 * part lookup and the AI assistant conversation preview).
 *
 * They exist so a visitor can see how a real SpareLink result is structured
 * before signing in. Every surface that renders them labels them as a sample
 * preview, and "Search catalogue" actions run a live `GET /parts` query rather
 * than linking to these records. Real part pages and directories always read
 * from the API.
 */
export interface SampleListing {
  key: string;
  partNumber: string;
  name: string;
  manufacturer: string;
  componentCategory: string;
  industrySlugs: readonly string[];
  description: string;
  specs: readonly { label: string; value: string }[];
  price: number;
  currency: string;
  minimumOrderQuantity: number;
  availableQuantity: number;
  condition: PartCondition;
  availabilityStatus: AvailabilityStatus;
  supplier: {
    businessName: string;
    supplierType: SupplierType;
    verificationStatus: VerificationStatus;
    city: string;
    state: string;
  };
  /** Extra search terms a buyer might type (machinery, nicknames, synonyms). */
  keywords: readonly string[];
}

export const SAMPLE_LISTINGS: readonly SampleListing[] = [
  {
    key: "sample-bearing-6205",
    partNumber: "6205-2RS",
    name: "Deep Groove Ball Bearing 6205-2RS",
    manufacturer: "SKF",
    componentCategory: "Bearings",
    industrySlugs: [
      "agriculture-agro-processing",
      "automotive-industry",
      "general-manufacturing",
      "textile-industry",
    ],
    description:
      "Sealed deep-groove bearing for conveyor pulleys, blower shafts and gearbox input shafts on continuous process lines.",
    specs: [
      { label: "Bore", value: "25 mm" },
      { label: "Outside diameter", value: "52 mm" },
      { label: "Width", value: "15 mm" },
      { label: "Seal", value: "2RS contact" },
    ],
    price: 640,
    currency: "INR",
    minimumOrderQuantity: 2,
    availableQuantity: 148,
    condition: "new",
    availabilityStatus: "in_stock",
    supplier: {
      businessName: "Deccan Bearing & Drive Systems",
      supplierType: "authorised_dealer",
      verificationStatus: "verified",
      city: "Nagpur",
      state: "Maharashtra",
    },
    keywords: ["bearing", "ball bearing", "6205", "skf", "conveyor", "deep groove"],
  },
  {
    key: "sample-motor-2hp",
    partNumber: "IE3-2HP-B3",
    name: "2 HP Three-Phase Foot-Mounted Motor",
    manufacturer: "Crompton",
    componentCategory: "Industrial motors",
    industrySlugs: [
      "agriculture-agro-processing",
      "food-beverage-processing",
      "general-manufacturing",
    ],
    description:
      "IE3 efficiency foot-mounted induction motor for hammer mills, hullers, pumps and small conveyors running on 415 V three-phase supply.",
    specs: [
      { label: "Power", value: "1.5 kW (2 HP)" },
      { label: "Supply", value: "415 V, 3-phase" },
      { label: "Frame", value: "90L, B3 foot" },
      { label: "Efficiency", value: "IE3" },
    ],
    price: 14850,
    currency: "INR",
    minimumOrderQuantity: 1,
    availableQuantity: 12,
    condition: "new",
    availabilityStatus: "in_stock",
    supplier: {
      businessName: "Vidarbha Power Drives",
      supplierType: "oem_supplier",
      verificationStatus: "verified",
      city: "Nashik",
      state: "Maharashtra",
    },
    keywords: [
      "2 hp",
      "2hp",
      "motor",
      "agro",
      "agro processing",
      "mill motor",
      "three phase",
      "crompton",
    ],
  },
  {
    key: "sample-belt-spb2240",
    partNumber: "SPB-2240",
    name: "V-Belt SPB 2240",
    manufacturer: "Fenner",
    componentCategory: "Belts",
    industrySlugs: [
      "agriculture-agro-processing",
      "automotive-industry",
      "general-manufacturing",
      "textile-industry",
      "paper-printing-packaging",
    ],
    description:
      "Wrapped wedge V-belt for rice hullers, flour mill drives and textile machinery. Heat and oil resistant under continuous duty.",
    specs: [
      { label: "Section", value: "SPB" },
      { label: "Pitch length", value: "2240 mm" },
      { label: "Top width", value: "16.3 mm" },
      { label: "Wedge angle", value: "40°" },
    ],
    price: 1180,
    currency: "INR",
    minimumOrderQuantity: 2,
    availableQuantity: 8,
    condition: "new",
    availabilityStatus: "low_stock",
    supplier: {
      businessName: "Deccan Bearing & Drive Systems",
      supplierType: "authorised_dealer",
      verificationStatus: "verified",
      city: "Nagpur",
      state: "Maharashtra",
    },
    keywords: ["belt", "v belt", "v-belt", "spb", "2240", "fenner", "drive belt"],
  },
  {
    key: "sample-valve-dn50",
    partNumber: "SS316-DN50-BFV",
    name: "SS316 Sanitary Butterfly Valve DN50",
    manufacturer: "Alfa Laval",
    componentCategory: "Stainless-steel valves",
    industrySlugs: ["pharmaceutical-industry", "food-beverage-processing", "chemical-petrochemical"],
    description:
      "Clamp-end sanitary butterfly valve with silicone seat for sterile transfer lines, CIP loops and filling machines.",
    specs: [
      { label: "Nominal size", value: "DN50 (2 in)" },
      { label: "Body", value: "SS316L" },
      { label: "Seat", value: "Silicone, clamp end" },
      { label: "Pressure", value: "PN10" },
    ],
    price: 9200,
    currency: "INR",
    minimumOrderQuantity: 1,
    availableQuantity: 6,
    condition: "new",
    availabilityStatus: "in_stock",
    supplier: {
      businessName: "Sahyadri Process Equipment",
      supplierType: "industry_specialised",
      verificationStatus: "verified",
      city: "Pune",
      state: "Maharashtra",
    },
    keywords: [
      "valve",
      "butterfly valve",
      "dn50",
      "sanitary",
      "ss316",
      "pharma",
      "food grade",
      "cip",
    ],
  },
  {
    key: "sample-screen-hammermill",
    partNumber: "HM-SCR-600",
    name: "Hammer Mill Screen 600 × 450 mm",
    manufacturer: "Shriram Agro Engineering",
    componentCategory: "Screens and sieves",
    industrySlugs: ["agriculture-agro-processing"],
    description:
      "Punched mild-steel screen for hammer mills and hullers. 1.2 mm aperture for fine grinding of grain and oil cakes.",
    specs: [
      { label: "Aperture", value: "1.2 mm" },
      { label: "Screen size", value: "600 × 450 mm" },
      { label: "Material", value: "MS, powder-coated" },
    ],
    price: 2350,
    currency: "INR",
    minimumOrderQuantity: 1,
    availableQuantity: 34,
    condition: "new",
    availabilityStatus: "in_stock",
    supplier: {
      businessName: "Nagpur Agro Milling Spares",
      supplierType: "industry_specialised",
      verificationStatus: "verified",
      city: "Nagpur",
      state: "Maharashtra",
    },
    keywords: [
      "screen",
      "sieve",
      "hammer mill",
      "rice huller",
      "huller",
      "milling",
      "agro",
      "600",
    ],
  },
  {
    key: "sample-seal-45",
    partNumber: "MS-45-SIC",
    name: "Mechanical Seal 45 mm, SiC / Carbon",
    manufacturer: "EagleBurgmann",
    componentCategory: "Pump seals",
    industrySlugs: ["pharmaceutical-industry", "food-beverage-processing", "chemical-petrochemical"],
    description:
      "Single-spring mechanical seal for centrifugal process pumps handling clean and mildly abrasive liquids.",
    specs: [
      { label: "Shaft diameter", value: "45 mm" },
      { label: "Faces", value: "SiC / carbon" },
      { label: "Elastomer", value: "FKM" },
      { label: "Pressure", value: "Up to 16 bar" },
    ],
    price: 3850,
    currency: "INR",
    minimumOrderQuantity: 1,
    availableQuantity: 18,
    condition: "new",
    availabilityStatus: "in_stock",
    supplier: {
      businessName: "Sahyadri Process Equipment",
      supplierType: "industry_specialised",
      verificationStatus: "verified",
      city: "Pune",
      state: "Maharashtra",
    },
    keywords: ["seal", "pump seal", "mechanical seal", "45", "pharma", "process pump"],
  },
  {
    key: "sample-gearbox-15",
    partNumber: "GBX-15-RC",
    name: "Helical Gearbox 15:1, Refurbished",
    manufacturer: "Shanthi Gears",
    componentCategory: "Gearboxes",
    industrySlugs: ["agriculture-agro-processing", "general-manufacturing"],
    description:
      "Workshop-reconditioned helical gearbox with new bearings and seals. Inspected and test-run under load before dispatch.",
    specs: [
      { label: "Ratio", value: "15:1" },
      { label: "Input speed", value: "Up to 1440 rpm" },
      { label: "Output torque", value: "420 Nm" },
      { label: "Mounting", value: "Foot-mounted" },
    ],
    price: 28500,
    currency: "INR",
    minimumOrderQuantity: 1,
    availableQuantity: 2,
    condition: "refurbished",
    availabilityStatus: "in_stock",
    supplier: {
      businessName: "Vidarbha Reconditioning Works",
      supplierType: "refurbished_used",
      verificationStatus: "verified",
      city: "Nagpur",
      state: "Maharashtra",
    },
    keywords: ["gearbox", "gear box", "refurbished", "15:1", "helical", "drive"],
  },
] as const;

/** Sample listing shown before a visitor types anything, when no industry is chosen. */
export const DEFAULT_SAMPLE_KEY = "sample-bearing-6205";
