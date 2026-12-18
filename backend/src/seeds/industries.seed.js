const { connectDB, disconnectDB } = require('../config/db');
const Industry = require('../models/Industry');

const INDUSTRIES_DATA = [
  {
    name: 'Agriculture and Agro Processing',
    slug: 'agriculture-agro-processing',
    description:
      'Spare parts for grain milling, rice mills, sugar processing, dairy plants, oil extraction, and agricultural machinery.',
    icon: 'Tractor',
    subcategories: [
      'Grain processing',
      'Rice mills',
      'Flour mills',
      'Sugar processing',
      'Dairy processing',
      'Oil extraction',
      'Food-grain storage',
      'Agricultural machinery',
      'Irrigation equipment',
      'Fertiliser production',
    ],
    relevantMachinery: [
      'Rice Huller',
      'Grain Elevator',
      'Hammer Mill',
      'Oil Expeller',
      'Roller Flour Mill',
      'Sugar Centrifuge',
      'Seed Cleaner',
      'Irrigation Pump',
    ],
    componentCategories: [
      'Conveyor belts',
      'Bearings',
      'Industrial motors',
      'Gearboxes',
      'Rollers',
      'Pumps',
      'Valves',
      'Hydraulic components',
      'Milling blades',
      'Screens and sieves',
    ],
    isActive: true,
  },
  {
    name: 'Pharmaceutical Industry',
    slug: 'pharmaceutical-industry',
    description:
      'Precision sanitary SS316 valves, cleanroom filtration, pump seals, and packaging components for pharma manufacturing.',
    icon: 'FlaskConical',
    subcategories: [
      'Pharmaceutical manufacturing',
      'Tablet manufacturing',
      'Capsule manufacturing',
      'Liquid medicine production',
      'Packaging',
      'Cleanroom equipment',
      'Laboratory equipment',
    ],
    relevantMachinery: [
      'Rotary Tablet Press',
      'Capsule Filling Machine',
      'Cleanroom HVAC Unit',
      'Liquid Filling Line',
      'Blister Packing Machine',
      'Fluid Bed Dryer',
      'Autoclave Steriliser',
    ],
    componentCategories: [
      'Stainless-steel valves',
      'Pump seals',
      'Filtration components',
      'Mixing blades',
      'Gaskets',
      'Packaging-machine parts',
      'Vacuum pumps',
      'Sensors',
      'Pressure gauges',
      'Food/pharma-grade conveyor components',
    ],
    isActive: true,
  },
  {
    name: 'Automotive Industry',
    slug: 'automotive-industry',
    description:
      'Heavy-duty actuators, robotic grippers, CNC tooling, hydraulic cylinders, and assembly-line spares for auto plants.',
    icon: 'Car',
    subcategories: [
      'Automobile manufacturing',
      'Auto components',
      'Assembly lines',
      'CNC machining',
      'Vehicle body manufacturing',
      'Engine manufacturing',
    ],
    relevantMachinery: [
      'Robotic Welding Cell',
      'CNC Machining Centre',
      'Hydraulic Stamping Press',
      'Paint Booth Conveyor',
      'Engine Assembly Line',
      'CMM Inspection Rig',
    ],
    componentCategories: [
      'Bearings',
      'Hydraulic cylinders',
      'Pneumatic valves',
      'Robotic grippers',
      'Motors',
      'Gearboxes',
      'Cutting tools',
      'Sensors',
      'Transmission components',
    ],
    isActive: true,
  },
  {
    name: 'Food and Beverage Processing',
    slug: 'food-beverage-processing',
    description:
      'Food-grade belts, hygienic stainless-steel pumps, homogenisers, refrigeration, and bottling-line spare parts.',
    icon: 'Utensils',
    subcategories: [
      'Dairy',
      'Beverage manufacturing',
      'Bakery',
      'Frozen food',
      'Meat processing',
      'Food packaging',
    ],
    relevantMachinery: [
      'Pasteuriser Unit',
      'Homogeniser',
      'Bottling & Capping Line',
      'Industrial Dough Mixer',
      'Blast Freezer',
      'Retort Steriliser',
    ],
    componentCategories: [
      'Food-grade belts',
      'Stainless-steel pumps',
      'Mixers',
      'Seals',
      'Refrigeration components',
      'Filling machine components',
      'Packaging equipment parts',
    ],
    isActive: true,
  },
  {
    name: 'Textile Industry',
    slug: 'textile-industry',
    description:
      'High-speed spindle parts, textile rollers, needles, loom components, and precision sensors for spinning and weaving mills.',
    icon: 'Shirt',
    subcategories: [
      'Spinning',
      'Weaving',
      'Knitting',
      'Dyeing',
      'Printing',
      'Garment manufacturing',
    ],
    relevantMachinery: [
      'Ring Spinning Frame',
      'Air-Jet Loom',
      'Circular Knitting Machine',
      'Jet Dyeing Machine',
      'Stenter Frame',
      'Rotary Screen Printer',
    ],
    componentCategories: [
      'Spindle components',
      'Textile rollers',
      'Belts',
      'Bearings',
      'Needles',
      'Motors',
      'Sensors',
      'Loom components',
    ],
    isActive: true,
  },
  {
    name: 'Chemical and Petrochemical Industry',
    slug: 'chemical-petrochemical',
    description:
      'Corrosion-resistant pumps, mechanical seals, high-pressure valves, compressors, and instrumentation for process plants.',
    icon: 'Atom',
    subcategories: [
      'Chemical processing',
      'Industrial gases',
      'Petroleum processing',
      'Paint manufacturing',
      'Polymer production',
    ],
    relevantMachinery: [
      'Chemical Reactor Vessel',
      'Centrifugal Process Pump',
      'Reciprocating Compressor',
      'Shell & Tube Heat Exchanger',
      'Distillation Column',
      'Industrial Disperser',
    ],
    componentCategories: [
      'Chemical-resistant pumps',
      'Industrial valves',
      'Mechanical seals',
      'Pressure sensors',
      'Compressors',
      'Heat exchanger components',
      'Corrosion-resistant fittings',
    ],
    isActive: true,
  },
  {
    name: 'General Manufacturing and Engineering',
    slug: 'general-manufacturing',
    description:
      'Versatile machine tooling, cutting tools, bearings, hydraulics, pneumatics, and automation spares for engineering units.',
    icon: 'Cog',
    subcategories: [
      'CNC machining',
      'Metal fabrication',
      'Foundries',
      'Welding',
      'Sheet metal',
      'Industrial automation',
    ],
    relevantMachinery: [
      'CNC Lathe',
      'Vertical Milling Machine',
      'Laser Cutting Machine',
      'Press Brake',
      'Induction Furnace',
      'Overhead EOT Crane',
    ],
    componentCategories: [
      'Cutting tools',
      'Bearings',
      'Motors',
      'Gearboxes',
      'Hydraulic components',
      'Pneumatic components',
      'Sensors',
      'Machine tooling',
    ],
    isActive: true,
  },
  {
    name: 'Electronics and Electrical Manufacturing',
    slug: 'electronics-electrical',
    description:
      'PLC modules, industrial relays, contactors, thermal cooling fans, connectors, and SMT assembly spares.',
    icon: 'Cpu',
    subcategories: [
      'PCB manufacturing',
      'Electrical equipment',
      'Semiconductor-related manufacturing',
      'Electronic assembly',
      'Control panels',
    ],
    relevantMachinery: [
      'SMT Pick-and-Place Machine',
      'Reflow Soldering Oven',
      'Wave Soldering System',
      'Automated Optical Inspection (AOI)',
      'PCB Drilling Machine',
      'Panel Testing Rig',
    ],
    componentCategories: [
      'Industrial relays',
      'Contactors',
      'PLC components',
      'Sensors',
      'Power supplies',
      'Cooling fans',
      'Connectors',
      'Circuit protection components',
    ],
    isActive: true,
  },
  {
    name: 'Paper, Printing and Packaging',
    slug: 'paper-printing-packaging',
    description:
      'Precision rollers, printing cylinders, slitter blades, pneumatic brakes, and drive belts for paper and packaging lines.',
    icon: 'Package',
    subcategories: [
      'Paper mills',
      'Printing presses',
      'Carton manufacturing',
      'Flexible packaging',
      'Label production',
    ],
    relevantMachinery: [
      'Fourdrinier Paper Machine',
      'Offset Printing Press',
      'Flexographic Printer',
      'Corrugation Line',
      'Die-Cutting & Creasing Machine',
      'Slitter Rewinder',
    ],
    componentCategories: [
      'Rollers',
      'Printing cylinders',
      'Belts',
      'Bearings',
      'Cutting blades',
      'Motors',
      'Pneumatic components',
    ],
    isActive: true,
  },
  {
    name: 'Plastics and Rubber Industry',
    slug: 'plastics-rubber',
    description:
      'Heater bands, screws and barrels, mould components, hydraulic valves, and cooling spares for extrusion and moulding.',
    icon: 'Layers',
    subcategories: [
      'Injection moulding',
      'Blow moulding',
      'Extrusion',
      'Rubber processing',
      'Mould manufacturing',
    ],
    relevantMachinery: [
      'Injection Moulding Machine',
      'Extrusion Blow Moulder',
      'Twin-Screw Extruder',
      'Banbury Rubber Mixer',
      'Thermoforming Machine',
      'Industrial Chiller',
    ],
    componentCategories: [
      'Heating elements',
      'Injection machine components',
      'Hydraulic valves',
      'Mould components',
      'Screws and barrels',
      'Cooling systems',
      'Sensors',
    ],
    isActive: true,
  },
];

async function seedIndustries() {
  const results = [];
  for (const item of INDUSTRIES_DATA) {
    const doc = await Industry.findOneAndUpdate(
      { slug: item.slug },
      { $set: item },
      { upsert: true, new: true, runValidators: true }
    );
    results.push(doc);
  }
  return results;
}

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      const seeded = await seedIndustries();
      console.log(`[Seed] Upserted ${seeded.length} industry verticals successfully.`);
      await disconnectDB();
      process.exit(0);
    } catch (error) {
      console.error('[Seed] Failed to seed industries:', error);
      await disconnectDB().catch(() => {});
      process.exit(1);
    }
  })();
}

module.exports = {
  INDUSTRIES_DATA,
  seedIndustries,
};
