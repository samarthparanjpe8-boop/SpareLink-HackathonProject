/**
 * The 10 canonical industry verticals (section 3.2).
 * Runtime lists come from GET /api/v1/industries; this constant is the
 * canonical taxonomy used for icons, onboarding previews and fallbacks.
 */

export type IndustryCode = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I" | "J";

export interface IndustrySeed {
  code: IndustryCode;
  name: string;
  /** Compact label for the topbar IndustrySwitcher and dense chips. */
  shortName: string;
  slug: string;
  /** Lucide icon key (mapped to a component in constants/iconMap). */
  icon: string;
  description: string;
  subcategories: string[];
  relevantMachinery: string[];
  componentCategories: string[];
}

export const INDUSTRIES: readonly IndustrySeed[] = [
  {
    code: "A",
    name: "Agriculture and Agro Processing",
    shortName: "Agriculture & Agro",
    slug: "agriculture-agro-processing",
    icon: "Tractor",
    description:
      "Spare parts for grain milling, sugar, dairy, irrigation, and agro-processing plants.",
    subcategories: [
      "Grain processing",
      "Rice mills",
      "Flour mills",
      "Sugar processing",
      "Dairy processing",
      "Oil extraction",
      "Food-grain storage",
      "Agricultural machinery",
      "Irrigation equipment",
      "Fertiliser production",
    ],
    relevantMachinery: [
      "Rice Huller",
      "Grain Elevator",
      "Hammer Mill",
      "Bucket Elevator",
      "Oil Expeller",
      "Roller Flour Mill",
      "Sugarcane Crusher",
      "Screw Conveyor",
      "Centrifugal Pump",
    ],
    componentCategories: [
      "Conveyor belts",
      "Bearings",
      "Industrial motors",
      "Gearboxes",
      "Rollers",
      "Pumps",
      "Valves",
      "Hydraulic components",
      "Milling blades",
      "Screens and sieves",
    ],
  },
  {
    code: "B",
    name: "Pharmaceutical Industry",
    shortName: "Pharmaceutical",
    slug: "pharmaceutical-industry",
    icon: "FlaskConical",
    description:
      "Sanitary valves, seals, filtration and packaging-machine spares for pharmaceutical manufacturing.",
    subcategories: [
      "Pharmaceutical manufacturing",
      "Tablet manufacturing",
      "Capsule manufacturing",
      "Liquid medicine production",
      "Packaging",
      "Cleanroom equipment",
      "Laboratory equipment",
    ],
    relevantMachinery: [
      "Tablet Compression Machine",
      "Capsule Filling Machine",
      "Liquid Filling Line",
      "Autoclave Sterilizer",
      "Fluid Bed Dryer",
      "Cleanroom AHU",
      "Blister Packing Machine",
      "High-Shear Mixer",
      "Bottle Washing Machine",
    ],
    componentCategories: [
      "Stainless-steel valves",
      "Pump seals",
      "Filtration components",
      "Mixing blades",
      "Gaskets",
      "Packaging-machine parts",
      "Vacuum pumps",
      "Sensors",
      "Pressure gauges",
      "Food/pharma-grade conveyor components",
    ],
  },
  {
    code: "C",
    name: "Automotive Industry",
    shortName: "Automotive",
    slug: "automotive-industry",
    icon: "Car",
    description:
      "Components for press shops, robotic welding cells, CNC machining centres and assembly lines.",
    subcategories: [
      "Automobile manufacturing",
      "Auto components",
      "Assembly lines",
      "CNC machining",
      "Vehicle body manufacturing",
      "Engine manufacturing",
    ],
    relevantMachinery: [
      "Robotic Welding Cell",
      "CNC Machining Centre",
      "Hydraulic Press Line",
      "Engine Assembly Line",
      "Body-in-White Conveyor",
      "Paint Booth Blower",
      "Gear Hobbing Machine",
      "Leak Test Rig",
    ],
    componentCategories: [
      "Bearings",
      "Hydraulic cylinders",
      "Pneumatic valves",
      "Robotic grippers",
      "Motors",
      "Gearboxes",
      "Cutting tools",
      "Sensors",
      "Transmission components",
    ],
  },
  {
    code: "D",
    name: "Food and Beverage Processing",
    shortName: "Food & Beverage",
    slug: "food-beverage-processing",
    icon: "UtensilsCrossed",
    description:
      "Food-grade belts, stainless-steel pumps, mixers, seals and refrigeration spares for dairy, beverage and packaging lines.",
    subcategories: [
      "Dairy",
      "Beverage manufacturing",
      "Bakery",
      "Frozen food",
      "Meat processing",
      "Food packaging",
    ],
    relevantMachinery: [
      "Pasteuriser",
      "Homogeniser",
      "Bottling Line",
      "Milk Separator",
      "Bakery Oven",
      "Freezer Tunnel",
      "Mixer Blender",
      "Retort Sterilizer",
      "CIP System",
      "Filling Machine",
    ],
    componentCategories: [
      "Food-grade belts",
      "Stainless-steel pumps",
      "Mixers",
      "Seals",
      "Refrigeration components",
      "Filling machine components",
      "Packaging equipment parts",
    ],
  },
  {
    code: "E",
    name: "Textile Industry",
    shortName: "Textile",
    slug: "textile-industry",
    icon: "Shirt",
    description:
      "Spindles, rollers, needles, loom parts and drives for spinning, weaving, dyeing and garment units.",
    subcategories: [
      "Spinning",
      "Weaving",
      "Knitting",
      "Dyeing",
      "Printing",
      "Garment manufacturing",
    ],
    relevantMachinery: [
      "Ring Frame",
      "Carding Machine",
      "Draw Frame",
      "Air-Jet Loom",
      "Rapier Loom",
      "Circular Knitting Machine",
      "Stenter Machine",
      "Warping Machine",
      "Overlock Sewing Machine",
    ],
    componentCategories: [
      "Spindle components",
      "Textile rollers",
      "Belts",
      "Bearings",
      "Needles",
      "Motors",
      "Sensors",
      "Loom components",
    ],
  },
  {
    code: "F",
    name: "Chemical and Petrochemical Industry",
    shortName: "Chemical & Petrochem",
    slug: "chemical-petrochemical",
    icon: "TestTube",
    description:
      "Corrosion-resistant pumps, valves, seals, compressors and heat-exchanger parts for chemical and petrochemical plants.",
    subcategories: [
      "Chemical processing",
      "Industrial gases",
      "Petroleum processing",
      "Paint manufacturing",
      "Polymer production",
    ],
    relevantMachinery: [
      "Chemical Reactor",
      "Distillation Column",
      "Heat Exchanger",
      "Centrifugal Compressor",
      "Storage Tank",
      "Agitated Vessel",
      "Cooling Tower",
      "Centrifuge",
      "Scrubber",
      "Transfer Pump",
    ],
    componentCategories: [
      "Chemical-resistant pumps",
      "Industrial valves",
      "Mechanical seals",
      "Pressure sensors",
      "Compressors",
      "Heat exchanger components",
      "Corrosion-resistant fittings",
    ],
  },
  {
    code: "G",
    name: "General Manufacturing and Engineering",
    shortName: "General Mfg & Engg",
    slug: "general-manufacturing",
    icon: "Factory",
    description:
      "Cutting tools, bearings, drives, hydraulics and pneumatics for job shops, foundries and fabrication units.",
    subcategories: [
      "CNC machining",
      "Metal fabrication",
      "Foundries",
      "Welding",
      "Sheet metal",
      "Industrial automation",
    ],
    relevantMachinery: [
      "CNC Lathe",
      "Vertical Machining Centre",
      "Hydraulic Press",
      "Induction Furnace",
      "Shot Blasting Machine",
      "Plasma Cutting Table",
      "Band Saw",
      "Air Compressor",
      "Robotic Arm Cell",
      "EDM Machine",
    ],
    componentCategories: [
      "Cutting tools",
      "Bearings",
      "Motors",
      "Gearboxes",
      "Hydraulic components",
      "Pneumatic components",
      "Sensors",
      "Machine tooling",
    ],
  },
  {
    code: "H",
    name: "Electronics and Electrical Manufacturing",
    shortName: "Electronics & Electrical",
    slug: "electronics-electrical",
    icon: "CircuitBoard",
    description:
      "Relays, contactors, PLC modules, sensors, fans and power supplies for panel builders and electronics plants.",
    subcategories: [
      "PCB manufacturing",
      "Electrical equipment",
      "Semiconductor-related manufacturing",
      "Electronic assembly",
      "Control panels",
    ],
    relevantMachinery: [
      "SMT Pick-and-Place Line",
      "Reflow Oven",
      "Wave Soldering Machine",
      "Control Panel Board",
      "Wire Harness Line",
      "PCB Drill",
      "Testing Bench",
      "Assembly Conveyor",
    ],
    componentCategories: [
      "Industrial relays",
      "Contactors",
      "PLC components",
      "Sensors",
      "Power supplies",
      "Cooling fans",
      "Connectors",
      "Circuit protection components",
    ],
  },
  {
    code: "I",
    name: "Paper, Printing and Packaging",
    shortName: "Paper & Packaging",
    slug: "paper-printing-packaging",
    icon: "Printer",
    description:
      "Rollers, cylinders, blades, belts and drives for paper mills, printing presses and packaging converters.",
    subcategories: [
      "Paper mills",
      "Printing presses",
      "Carton manufacturing",
      "Flexible packaging",
      "Label production",
    ],
    relevantMachinery: [
      "Fourdrinier Paper Machine",
      "Offset Printing Press",
      "Flexographic Press",
      "Corrugator",
      "Slitter Rewinder",
      "Die Cutting Machine",
      "Laminator",
      "Folder Gluer",
      "Calender Stack",
    ],
    componentCategories: [
      "Rollers",
      "Printing cylinders",
      "Belts",
      "Bearings",
      "Cutting blades",
      "Motors",
      "Pneumatic components",
    ],
  },
  {
    code: "J",
    name: "Plastics and Rubber Industry",
    shortName: "Plastics & Rubber",
    slug: "plastics-rubber",
    icon: "Layers",
    description:
      "Heating elements, screws and barrels, mould components, hydraulics and cooling parts for plastics and rubber processing.",
    subcategories: [
      "Injection moulding",
      "Blow moulding",
      "Extrusion",
      "Rubber processing",
      "Mould manufacturing",
    ],
    relevantMachinery: [
      "Injection Moulding Machine",
      "Twin-Screw Extruder",
      "Blow Moulding Machine",
      "Two-Roll Mill",
      "Banbury Mixer",
      "Compression Moulding Press",
      "Chiller Unit",
      "Granulator",
      "Mould Temperature Controller",
    ],
    componentCategories: [
      "Heating elements",
      "Injection machine components",
      "Hydraulic valves",
      "Mould components",
      "Screws and barrels",
      "Cooling systems",
      "Sensors",
    ],
  },
] as const;

export const INDUSTRY_BY_SLUG: Readonly<Record<string, IndustrySeed>> = Object.fromEntries(
  INDUSTRIES.map((industry) => [industry.slug, industry]),
);

export const INDUSTRY_BY_CODE: Readonly<Record<IndustryCode, IndustrySeed>> = Object.fromEntries(
  INDUSTRIES.map((industry) => [industry.code, industry]),
) as Record<IndustryCode, IndustrySeed>;

export const INDUSTRY_SLUGS: readonly string[] = INDUSTRIES.map((industry) => industry.slug);

/** Compact industry label resolved by slug, falling back to the full name. */
export function industryShortName(industry: { name: string; slug?: string | null }): string {
  const seed = industry.slug ? INDUSTRY_BY_SLUG[industry.slug] : undefined;
  return seed?.shortName ?? industry.name;
}
