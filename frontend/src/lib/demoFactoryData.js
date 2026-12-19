/**
 * Local demo-mode dataset & persistence for the Factory workspace.
 *
 * Used ONLY when `AuthProvider.isDemo === true` (`token` starts with `demo:`)
 * so evaluators can exercise every factory page, filter, map, request modal,
 * timeline, transaction drawer and profile editor without a running backend.
 * Live authenticated sessions always call `@/services/*` and never read this.
 */
import { allDemoIndustries, createDemoSession } from "@/lib/demoAuth";
const DEMO_STORE_KEY = "sparelink_demo_factory_v1";
function industryBySlug(industries, slug) {
    return industries.find((ind) => ind.slug === slug) ?? industries[0];
}
function buildDemoSuppliers(industries) {
    const agro = industryBySlug(industries, "agriculture-agro-processing");
    const food = industryBySlug(industries, "food-beverage-processing");
    const pharma = industryBySlug(industries, "pharmaceutical-industry");
    const auto = industryBySlug(industries, "automotive-industry");
    const gen = industryBySlug(industries, "general-manufacturing");
    const chem = industryBySlug(industries, "chemical-petrochemical");
    const pkg = industryBySlug(industries, "paper-printing-packaging");
    const stamp = "2026-10-15T09:00:00.000Z";
    return [
        {
            _id: "demo-sup-01",
            userId: "demo-sup-user-01",
            businessName: "Deccan Bearing & Drive Systems",
            description: "Authorised dealer for bearings, belts, gearboxes and industrial motors serving process plants across Vidarbha.",
            supplierType: "authorised_dealer",
            industriesServed: [agro, auto, gen],
            machinerySupported: ["Rice Huller", "Hammer Mill", "Screw Conveyor", "CNC Machining Centre"],
            componentCategories: ["Bearings", "Industrial motors", "Gearboxes", "Conveyor belts", "Belts"],
            brandsSupported: ["SKF", "Fenner", "Siemens", "ABB"],
            servicesOffered: ["Supply", "Emergency Dispatch", "Installation", "AMC"],
            address: "Shop 7, Industrial Estate, Kamptee Road",
            city: "Nagpur",
            state: "Maharashtra",
            pinCode: "440026",
            location: { type: "Point", coordinates: [79.107, 21.165] },
            gstNumber: "27AABCD4321E1Z4",
            verificationStatus: "verified",
            distanceKm: 16.4,
            createdAt: stamp,
            updatedAt: stamp,
        },
        {
            _id: "demo-sup-02",
            userId: "demo-sup-user-02",
            businessName: "Nagpur Agro Milling Spares",
            description: "Specialised supplier for rice huller rolls, hammer mill screens, bucket elevator buckets and grain-line conveyors.",
            supplierType: "industry_specialised",
            industriesServed: [agro, food],
            machinerySupported: ["Rice Huller", "Hammer Mill", "Bucket Elevator", "Roller Flour Mill"],
            componentCategories: ["Screens and sieves", "Milling blades", "Conveyor belts", "Rollers", "Bearings"],
            brandsSupported: ["Shriram Agro", "Satake Compatible", "Fenner"],
            servicesOffered: ["Supply", "Emergency Dispatch", "Custom Machining"],
            address: "Plot B-22, MIDC Kalmeshwar Road",
            city: "Nagpur",
            state: "Maharashtra",
            pinCode: "440013",
            location: { type: "Point", coordinates: [78.918, 21.182] },
            gstNumber: "27AABCN8842K1Z1",
            verificationStatus: "verified",
            distanceKm: 9.6,
            createdAt: stamp,
            updatedAt: stamp,
        },
        {
            _id: "demo-sup-03",
            userId: "demo-sup-user-03",
            businessName: "Vidarbha Power Drives",
            description: "OEM supplier for IE3/IE4 induction motors, VFDs and helical gearboxes with regional stock in Nashik and Nagpur.",
            supplierType: "oem_supplier",
            industriesServed: [agro, food, gen],
            machinerySupported: ["Hammer Mill", "Centrifugal Pump", "Pasteuriser", "Air Compressor"],
            componentCategories: ["Industrial motors", "Gearboxes", "Motors", "Pumps"],
            brandsSupported: ["Crompton", "ABB", "Bonfiglioli"],
            servicesOffered: ["Supply", "Installation", "AMC"],
            address: "Gate 4, Ambad MIDC Sector C",
            city: "Nashik",
            state: "Maharashtra",
            pinCode: "422010",
            location: { type: "Point", coordinates: [73.739, 19.956] },
            gstNumber: "27AABCV1198M1Z7",
            verificationStatus: "verified",
            distanceKm: 562,
            createdAt: stamp,
            updatedAt: stamp,
        },
        {
            _id: "demo-sup-04",
            userId: "demo-sup-user-04",
            businessName: "Sahyadri Process Equipment",
            description: "Sanitary valves, mechanical seals, food-grade hoses and CIP line spares for dairy, beverage and pharma facilities.",
            supplierType: "industry_specialised",
            industriesServed: [food, pharma, chem],
            machinerySupported: ["Pasteuriser", "Homogeniser", "CIP System", "Filling Machine"],
            componentCategories: ["Stainless-steel pumps", "Seals", "Pump seals", "Stainless-steel valves", "Food-grade belts"],
            brandsSupported: ["Alfa Laval", "EagleBurgmann", "Grundfos"],
            servicesOffered: ["Supply", "Installation", "Repair"],
            address: "Plot 88, Bhosari MIDC Phase II",
            city: "Pune",
            state: "Maharashtra",
            pinCode: "411026",
            location: { type: "Point", coordinates: [73.847, 18.628] },
            gstNumber: "27AABCS5510P1Z9",
            verificationStatus: "verified",
            distanceKm: 604,
            createdAt: stamp,
            updatedAt: stamp,
        },
        {
            _id: "demo-sup-05",
            userId: "demo-sup-user-05",
            businessName: "Vidarbha Reconditioning Works",
            description: "Workshop-reconditioned gearboxes, centrifugal pumps and motors, load-tested with 6-month service warranty.",
            supplierType: "refurbished_used",
            industriesServed: [agro, gen, pkg],
            machinerySupported: ["Sugarcane Crusher", "Oil Expeller", "Screw Conveyor", "Hydraulic Press"],
            componentCategories: ["Gearboxes", "Pumps", "Industrial motors", "Hydraulic components"],
            brandsSupported: ["Shanthi Gears", "Elecon", "KSB"],
            servicesOffered: ["Supply", "Repair", "Emergency Dispatch"],
            address: "Shed 3, MIDC Butibori",
            city: "Nagpur",
            state: "Maharashtra",
            pinCode: "441122",
            location: { type: "Point", coordinates: [78.988, 20.922] },
            gstNumber: "27AABCV6401D1Z2",
            verificationStatus: "verified",
            distanceKm: 20.6,
            createdAt: stamp,
            updatedAt: stamp,
        },
        {
            _id: "demo-sup-06",
            userId: "demo-sup-user-06",
            businessName: "Central India Hydraulics & Seals",
            description: "Multi-brand stockist for hydraulic valves, cylinder seal kits, pressure gauges and high-pressure hose assemblies.",
            supplierType: "industrial_distributor",
            industriesServed: [agro, auto, gen],
            machinerySupported: ["Oil Expeller", "Hydraulic Press", "Sugarcane Crusher"],
            componentCategories: ["Hydraulic components", "Valves", "Pumps", "Seals"],
            brandsSupported: ["Rexroth", "Hallite", "Yukon", "Parker"],
            servicesOffered: ["Supply", "Emergency Dispatch", "Repair"],
            address: "19, Central Avenue Industrial Wing",
            city: "Nagpur",
            state: "Maharashtra",
            pinCode: "440008",
            location: { type: "Point", coordinates: [79.101, 21.148] },
            verificationStatus: "pending",
            distanceKm: 15.1,
            createdAt: stamp,
            updatedAt: stamp,
        },
        {
            _id: "demo-sup-07",
            userId: "demo-sup-user-07",
            businessName: "Kaveri Food-Grade Conveyors",
            description: "Custom-cleated PU/PVC food-grade belts, modular plastic chains and stainless rollers for dairy and bottling plants.",
            supplierType: "custom_manufacturing",
            industriesServed: [food, agro, pkg],
            machinerySupported: ["Bottling Line", "Filling Machine", "Packaging lines", "Bucket Elevator"],
            componentCategories: ["Food-grade belts", "Conveyor belts", "Packaging equipment parts", "Rollers"],
            brandsSupported: ["Habasit", "Intralox", "Kaveri"],
            servicesOffered: ["Supply", "Custom Machining", "Installation"],
            address: "Plot 12, Sidco Industrial Estate",
            city: "Coimbatore",
            state: "Tamil Nadu",
            pinCode: "641021",
            location: { type: "Point", coordinates: [76.982, 10.946] },
            gstNumber: "33AABCK3209H1Z8",
            verificationStatus: "verified",
            distanceKm: 1148,
            createdAt: stamp,
            updatedAt: stamp,
        },
    ];
}
function buildDemoParts(industries, suppliers) {
    const agro = industryBySlug(industries, "agriculture-agro-processing");
    const food = industryBySlug(industries, "food-beverage-processing");
    const gen = industryBySlug(industries, "general-manufacturing");
    const pharma = industryBySlug(industries, "pharmaceutical-industry");
    const stamp = "2026-11-20T10:00:00.000Z";
    const sup = (id) => suppliers.find((s) => s._id === id) ?? suppliers[0];
    return [
        {
            _id: "demo-part-01",
            supplierId: sup("demo-sup-01"),
            name: "Deep Groove Ball Bearing 6205-2RS",
            partNumber: "6205-2RS",
            description: "Sealed deep-groove bearing for conveyor pulleys, blower shafts and rice huller drive shafts on continuous three-shift lines.",
            industryIds: [agro, gen],
            machineryCategories: ["Rice Huller", "Screw Conveyor", "Hammer Mill"],
            componentCategory: "Bearings",
            manufacturer: "SKF",
            specifications: { Bore: "25 mm", "Outside diameter": "52 mm", Width: "15 mm", Seal: "2RS contact" },
            images: [],
            price: 640,
            currency: "INR",
            availableQuantity: 148,
            lowStockThreshold: 15,
            minimumOrderQuantity: 2,
            condition: "new",
            availabilityStatus: "in_stock",
            isActive: true,
            distanceKm: sup("demo-sup-01").distanceKm,
            createdAt: stamp,
            updatedAt: stamp,
        },
        {
            _id: "demo-part-02",
            supplierId: sup("demo-sup-02"),
            name: "Hammer Mill Screen 600 × 450 mm (1.2 mm)",
            partNumber: "HM-SCR-600",
            description: "Punched mild-steel screen for grain hammer mills and paddy hullers. 1.2 mm precision aperture for consistent particle grading.",
            industryIds: [agro],
            machineryCategories: ["Hammer Mill", "Rice Huller"],
            componentCategory: "Screens and sieves",
            manufacturer: "Shriram Agro",
            specifications: { Aperture: "1.2 mm", Dimensions: "600 × 450 mm", Material: "Hardened MS" },
            images: [],
            price: 2350,
            currency: "INR",
            availableQuantity: 34,
            lowStockThreshold: 6,
            minimumOrderQuantity: 1,
            condition: "new",
            availabilityStatus: "in_stock",
            isActive: true,
            distanceKm: sup("demo-sup-02").distanceKm,
            createdAt: stamp,
            updatedAt: stamp,
        },
        {
            _id: "demo-part-03",
            supplierId: sup("demo-sup-01"),
            name: "Wrapped Wedge V-Belt SPB 2240",
            partNumber: "SPB-2240",
            description: "Heat- and oil-resistant wedge V-belt for rice hullers, roller flour mills and bucket elevator head drives.",
            industryIds: [agro, gen],
            machineryCategories: ["Rice Huller", "Roller Flour Mill", "Bucket Elevator"],
            componentCategory: "Conveyor belts",
            manufacturer: "Fenner",
            specifications: { Section: "SPB", "Pitch length": "2240 mm", "Top width": "16.3 mm" },
            images: [],
            price: 1180,
            currency: "INR",
            availableQuantity: 6,
            lowStockThreshold: 10,
            minimumOrderQuantity: 2,
            condition: "new",
            availabilityStatus: "low_stock",
            isActive: true,
            distanceKm: sup("demo-sup-01").distanceKm,
            createdAt: stamp,
            updatedAt: stamp,
        },
        {
            _id: "demo-part-04",
            supplierId: sup("demo-sup-03"),
            name: "IE3 Three-Phase Motor 2 HP (1.5 kW, B3)",
            partNumber: "IE3-2HP-B3",
            description: "High-efficiency foot-mounted induction motor suited for agro hammer mills, centrifugal pumps and auxiliary conveyors.",
            industryIds: [agro, food, gen],
            machineryCategories: ["Hammer Mill", "Centrifugal Pump", "Pasteuriser"],
            componentCategory: "Industrial motors",
            manufacturer: "Crompton",
            specifications: { Power: "1.5 kW (2 HP)", Supply: "415 V, 3-phase", Frame: "90L, B3", Efficiency: "IE3" },
            images: [],
            price: 14850,
            currency: "INR",
            availableQuantity: 12,
            lowStockThreshold: 3,
            minimumOrderQuantity: 1,
            condition: "new",
            availabilityStatus: "in_stock",
            isActive: true,
            distanceKm: sup("demo-sup-03").distanceKm,
            createdAt: stamp,
            updatedAt: stamp,
        },
        {
            _id: "demo-part-05",
            supplierId: sup("demo-sup-04"),
            name: "SS316 Sanitary Butterfly Valve DN50",
            partNumber: "SS316-DN50-BFV",
            description: "Clamp-end sanitary butterfly valve with food-grade silicone seat for dairy pasteurisers, CIP manifolds and filling lines.",
            industryIds: [food, pharma],
            machineryCategories: ["Pasteuriser", "CIP System", "Filling Machine"],
            componentCategory: "Stainless-steel pumps",
            manufacturer: "Alfa Laval",
            specifications: { Size: "DN50 (2 in)", Body: "SS316L", Seat: "Silicone", Pressure: "PN10" },
            images: [],
            price: 9200,
            currency: "INR",
            availableQuantity: 9,
            lowStockThreshold: 4,
            minimumOrderQuantity: 1,
            condition: "new",
            availabilityStatus: "in_stock",
            isActive: true,
            distanceKm: sup("demo-sup-04").distanceKm,
            createdAt: stamp,
            updatedAt: stamp,
        },
        {
            _id: "demo-part-06",
            supplierId: sup("demo-sup-05"),
            name: "Helical Gearbox Ratio 15:1 (Reconditioned)",
            partNumber: "GBX-15-RC",
            description: "Workshop-reconditioned helical reduction gearbox fitted with fresh bearings and oil seals; bench-tested under load prior to dispatch.",
            industryIds: [agro, gen],
            machineryCategories: ["Sugarcane Crusher", "Oil Expeller", "Screw Conveyor"],
            componentCategory: "Gearboxes",
            manufacturer: "Shanthi Gears",
            specifications: { Ratio: "15:1", "Input speed": "1440 rpm", Torque: "420 Nm", Mounting: "Foot" },
            images: [],
            price: 28500,
            currency: "INR",
            availableQuantity: 2,
            lowStockThreshold: 2,
            minimumOrderQuantity: 1,
            condition: "refurbished",
            availabilityStatus: "in_stock",
            isActive: true,
            distanceKm: sup("demo-sup-05").distanceKm,
            createdAt: stamp,
            updatedAt: stamp,
        },
        {
            _id: "demo-part-07",
            supplierId: sup("demo-sup-04"),
            name: "Mechanical Pump Seal 45 mm SiC/Carbon",
            partNumber: "MS-45-SIC",
            description: "Single-spring mechanical seal with FKM elastomer for dairy pasteuriser feed pumps and CIP transfer pumps.",
            industryIds: [food, pharma],
            machineryCategories: ["Pasteuriser", "Homogeniser", "CIP System"],
            componentCategory: "Seals",
            manufacturer: "EagleBurgmann",
            specifications: { "Shaft dia": "45 mm", Faces: "SiC / Carbon", Elastomer: "FKM", Pressure: "16 bar" },
            images: [],
            price: 3850,
            currency: "INR",
            availableQuantity: 4,
            lowStockThreshold: 5,
            minimumOrderQuantity: 1,
            condition: "new",
            availabilityStatus: "low_stock",
            isActive: true,
            distanceKm: sup("demo-sup-04").distanceKm,
            createdAt: stamp,
            updatedAt: stamp,
        },
        {
            _id: "demo-part-08",
            supplierId: sup("demo-sup-07"),
            name: "Food-Grade PU Cleated Belt 400 mm",
            partNumber: "FG-PU-400",
            description: "Custom-welded white polyurethane food-grade conveyor belt with 25 mm flights for dairy and grain packaging elevators.",
            industryIds: [food, agro],
            machineryCategories: ["Filling Machine", "Bucket Elevator", "Bottling Line"],
            componentCategory: "Food-grade belts",
            manufacturer: "Habasit",
            specifications: { Width: "400 mm", Material: "FDA PU", Thickness: "2.2 mm", Temp: "-20 to +80 °C" },
            images: [],
            price: 11400,
            currency: "INR",
            availableQuantity: 0,
            lowStockThreshold: 2,
            minimumOrderQuantity: 1,
            condition: "new",
            availabilityStatus: "made_to_order",
            isActive: true,
            distanceKm: sup("demo-sup-07").distanceKm,
            createdAt: stamp,
            updatedAt: stamp,
        },
        {
            _id: "demo-part-09",
            supplierId: sup("demo-sup-06"),
            name: "Hydraulic Cylinder Seal Kit 63 mm",
            partNumber: "HK-63-SEAL",
            description: "Complete polyurethane rod/piston seal kit for oil expeller hydraulic presses and gate actuators.",
            industryIds: [agro, gen],
            machineryCategories: ["Oil Expeller", "Hydraulic Press"],
            componentCategory: "Hydraulic components",
            manufacturer: "Hallite",
            specifications: { "Bore dia": "63 mm", "Rod dia": "36 mm", Pressure: "250 bar" },
            images: [],
            price: 3250,
            currency: "INR",
            availableQuantity: 19,
            lowStockThreshold: 5,
            minimumOrderQuantity: 1,
            condition: "new",
            availabilityStatus: "in_stock",
            isActive: true,
            distanceKm: sup("demo-sup-06").distanceKm,
            createdAt: stamp,
            updatedAt: stamp,
        },
        {
            _id: "demo-part-10",
            supplierId: sup("demo-sup-02"),
            name: "Hardened Milling Blade Set (12 pcs)",
            partNumber: "MB-SET-12",
            description: "EN-45 spring-steel hammer blades heat-treated for high-throughput paddy and maize milling lines.",
            industryIds: [agro],
            machineryCategories: ["Hammer Mill", "Rice Huller"],
            componentCategory: "Milling blades",
            manufacturer: "Shriram Agro",
            specifications: { Alloy: "EN-45", Hardness: "54 HRC", Pack: "12 blades" },
            images: [],
            price: 4950,
            currency: "INR",
            availableQuantity: 27,
            lowStockThreshold: 6,
            minimumOrderQuantity: 1,
            condition: "new",
            availabilityStatus: "in_stock",
            isActive: true,
            distanceKm: sup("demo-sup-02").distanceKm,
            createdAt: stamp,
            updatedAt: stamp,
        },
    ];
}
function buildInitialRequests(factory, suppliers, parts, industries) {
    const agro = industryBySlug(industries, "agriculture-agro-processing");
    const food = industryBySlug(industries, "food-beverage-processing");
    const sup = (id) => suppliers.find((s) => s._id === id) ?? suppliers[0];
    const part = (id) => parts.find((p) => p._id === id) ?? parts[0];
    const toRawPart = (p) => ({
        ...p,
        supplierId: p.supplierId._id,
        industryIds: p.industryIds.map((ind) => ind._id),
    });
    return [
        {
            _id: "demo-req-01",
            requestId: "REQ-2026-000148",
            factoryId: factory,
            supplierId: sup("demo-sup-01"),
            sparePartId: toRawPart(part("demo-part-03")),
            industryId: agro,
            quantity: 6,
            targetPrice: 1120,
            quotedPrice: 1150,
            deliveryLocation: "Gate 2, Vidarbha Agro Processing Works, Plot 14, MIDC Hingna Road, Nagpur 440018",
            requiredDeliveryDate: "2026-12-22T00:00:00.000Z",
            additionalRequirements: "Matched batch set for Rice Milling Line #2 main pulley drive.",
            status: "quoted",
            statusHistory: [
                {
                    status: "pending",
                    changedBy: factory.userId,
                    note: "Submitted request for 6 units.",
                    changedAt: "2026-12-16T09:15:00.000Z",
                },
                {
                    status: "quoted",
                    changedBy: sup("demo-sup-01").userId,
                    note: "Quoted ₹1,150/unit for matched Fenner SPB-2240 lot; ready for same-day Nagpur dispatch.",
                    changedAt: "2026-12-16T14:40:00.000Z",
                },
            ],
            createdAt: "2026-12-16T09:15:00.000Z",
            updatedAt: "2026-12-16T14:40:00.000Z",
        },
        {
            _id: "demo-req-02",
            requestId: "REQ-2026-000145",
            factoryId: factory,
            supplierId: sup("demo-sup-02"),
            sparePartId: toRawPart(part("demo-part-02")),
            industryId: agro,
            quantity: 4,
            targetPrice: 2300,
            deliveryLocation: "Stores Receiving Bay, Plot 14, MIDC Hingna Road, Nagpur 440018",
            requiredDeliveryDate: "2026-12-24T00:00:00.000Z",
            additionalRequirements: "Include material test certificate if available.",
            status: "pending",
            statusHistory: [
                {
                    status: "pending",
                    changedBy: factory.userId,
                    note: "Urgent stock replenishment for hammer mill #1.",
                    changedAt: "2026-12-17T11:20:00.000Z",
                },
            ],
            createdAt: "2026-12-17T11:20:00.000Z",
            updatedAt: "2026-12-17T11:20:00.000Z",
        },
        {
            _id: "demo-req-03",
            requestId: "REQ-2026-000139",
            factoryId: factory,
            supplierId: sup("demo-sup-04"),
            sparePartId: toRawPart(part("demo-part-07")),
            industryId: food,
            quantity: 3,
            quotedPrice: 3850,
            deliveryLocation: "Dairy Line Receiving, Plot 14, MIDC Hingna Road, Nagpur 440018",
            requiredDeliveryDate: "2026-12-20T00:00:00.000Z",
            status: "processing",
            statusHistory: [
                {
                    status: "pending",
                    changedBy: factory.userId,
                    note: "Requested 3 seals for pasteuriser feed pumps.",
                    changedAt: "2026-12-11T08:00:00.000Z",
                },
                {
                    status: "quoted",
                    changedBy: sup("demo-sup-04").userId,
                    note: "Confirmed ex-stock Pune at ₹3,850/unit.",
                    changedAt: "2026-12-11T12:15:00.000Z",
                },
                {
                    status: "accepted",
                    changedBy: sup("demo-sup-04").userId,
                    note: "Order confirmed and transaction TXN-2026-000094 created.",
                    changedAt: "2026-12-12T10:05:00.000Z",
                },
                {
                    status: "processing",
                    changedBy: sup("demo-sup-04").userId,
                    note: "Dispatched via BlueDart Surface from Bhosari MIDC.",
                    changedAt: "2026-12-13T16:30:00.000Z",
                },
            ],
            createdAt: "2026-12-11T08:00:00.000Z",
            updatedAt: "2026-12-13T16:30:00.000Z",
        },
        {
            _id: "demo-req-04",
            requestId: "REQ-2026-000131",
            factoryId: factory,
            supplierId: sup("demo-sup-01"),
            sparePartId: toRawPart(part("demo-part-01")),
            industryId: agro,
            quantity: 20,
            quotedPrice: 620,
            deliveryLocation: "Plot 14, MIDC Hingna Road, Nagpur 440018",
            status: "completed",
            statusHistory: [
                {
                    status: "pending",
                    changedBy: factory.userId,
                    changedAt: "2026-11-24T09:00:00.000Z",
                },
                {
                    status: "accepted",
                    changedBy: sup("demo-sup-01").userId,
                    note: "Bulk 20-unit discount applied at ₹620/unit.",
                    changedAt: "2026-11-24T13:10:00.000Z",
                },
                {
                    status: "processing",
                    changedBy: sup("demo-sup-01").userId,
                    note: "Picked up by plant courier.",
                    changedAt: "2026-11-25T09:45:00.000Z",
                },
                {
                    status: "completed",
                    changedBy: sup("demo-sup-01").userId,
                    note: "Signed delivery challan received.",
                    changedAt: "2026-11-25T15:20:00.000Z",
                },
            ],
            createdAt: "2026-11-24T09:00:00.000Z",
            updatedAt: "2026-11-25T15:20:00.000Z",
        },
        {
            _id: "demo-req-05",
            requestId: "REQ-2026-000126",
            factoryId: factory,
            supplierId: sup("demo-sup-05"),
            sparePartId: toRawPart(part("demo-part-06")),
            industryId: agro,
            quantity: 1,
            quotedPrice: 28500,
            deliveryLocation: "Plot 14, MIDC Hingna Road, Nagpur 440018",
            status: "accepted",
            statusHistory: [
                {
                    status: "pending",
                    changedBy: factory.userId,
                    changedAt: "2026-12-14T10:30:00.000Z",
                },
                {
                    status: "accepted",
                    changedBy: sup("demo-sup-05").userId,
                    note: "Load test sheet attached; confirmed for dispatch.",
                    changedAt: "2026-12-15T11:00:00.000Z",
                },
            ],
            createdAt: "2026-12-14T10:30:00.000Z",
            updatedAt: "2026-12-15T11:00:00.000Z",
        },
        {
            _id: "demo-req-06",
            requestId: "REQ-2026-000118",
            factoryId: factory,
            supplierId: sup("demo-sup-07"),
            sparePartId: toRawPart(part("demo-part-08")),
            industryId: food,
            quantity: 2,
            targetPrice: 10000,
            deliveryLocation: "Plot 14, MIDC Hingna Road, Nagpur 440018",
            status: "rejected",
            rejectionReason: "Minimum fabrication batch for custom 25 mm cleated FDA PU belt is 4 lengths at ₹11,400/unit.",
            statusHistory: [
                {
                    status: "pending",
                    changedBy: factory.userId,
                    changedAt: "2026-11-12T10:00:00.000Z",
                },
                {
                    status: "rejected",
                    changedBy: sup("demo-sup-07").userId,
                    note: "Minimum fabrication batch for custom 25 mm cleated FDA PU belt is 4 lengths at ₹11,400/unit.",
                    changedAt: "2026-11-13T11:30:00.000Z",
                },
            ],
            createdAt: "2026-11-12T10:00:00.000Z",
            updatedAt: "2026-11-13T11:30:00.000Z",
        },
    ];
}
function buildInitialTransactions(factory, suppliers, parts, requests, industries) {
    const agro = industryBySlug(industries, "agriculture-agro-processing");
    const food = industryBySlug(industries, "food-beverage-processing");
    const sup = (id) => suppliers.find((s) => s._id === id) ?? suppliers[0];
    const part = (id) => parts.find((p) => p._id === id) ?? parts[0];
    const toRawPart = (p) => ({
        ...p,
        supplierId: p.supplierId._id,
        industryIds: p.industryIds.map((ind) => ind._id),
    });
    const reqFor = (id) => {
        const r = requests.find((item) => item._id === id);
        if (!r)
            return null;
        return {
            ...r,
            factoryId: r.factoryId._id,
            supplierId: r.supplierId._id,
            sparePartId: r.sparePartId._id,
            industryId: r.industryId._id,
        };
    };
    return [
        {
            _id: "demo-txn-01",
            transactionId: "TXN-2026-000095",
            requestId: reqFor("demo-req-05"),
            factoryId: factory,
            supplierId: sup("demo-sup-05"),
            sparePartId: toRawPart(part("demo-part-06")),
            industryId: agro,
            componentCategory: "Gearboxes",
            quantity: 1,
            unitPrice: 28500,
            totalAmount: 28500,
            transactionDate: "2026-12-15T11:00:00.000Z",
            transactionStatus: "confirmed",
            paymentStatus: "not_implemented",
            deliveryStatus: "not_implemented",
            createdAt: "2026-12-15T11:00:00.000Z",
            updatedAt: "2026-12-15T11:00:00.000Z",
        },
        {
            _id: "demo-txn-02",
            transactionId: "TXN-2026-000094",
            requestId: reqFor("demo-req-03"),
            factoryId: factory,
            supplierId: sup("demo-sup-04"),
            sparePartId: toRawPart(part("demo-part-07")),
            industryId: food,
            componentCategory: "Seals",
            quantity: 3,
            unitPrice: 3850,
            totalAmount: 11550,
            transactionDate: "2026-12-12T10:05:00.000Z",
            transactionStatus: "processing",
            paymentStatus: "not_implemented",
            deliveryStatus: "not_implemented",
            createdAt: "2026-12-12T10:05:00.000Z",
            updatedAt: "2026-12-13T16:30:00.000Z",
        },
        {
            _id: "demo-txn-03",
            transactionId: "TXN-2026-000089",
            requestId: reqFor("demo-req-04"),
            factoryId: factory,
            supplierId: sup("demo-sup-01"),
            sparePartId: toRawPart(part("demo-part-01")),
            industryId: agro,
            componentCategory: "Bearings",
            quantity: 20,
            unitPrice: 620,
            totalAmount: 12400,
            transactionDate: "2026-11-24T13:10:00.000Z",
            transactionStatus: "completed",
            paymentStatus: "not_implemented",
            deliveryStatus: "not_implemented",
            createdAt: "2026-11-24T13:10:00.000Z",
            updatedAt: "2026-11-25T15:20:00.000Z",
        },
        {
            _id: "demo-txn-04",
            transactionId: "TXN-2026-000081",
            requestId: null,
            factoryId: factory,
            supplierId: sup("demo-sup-03"),
            sparePartId: toRawPart(part("demo-part-04")),
            industryId: agro,
            componentCategory: "Industrial motors",
            quantity: 2,
            unitPrice: 14850,
            totalAmount: 29700,
            transactionDate: "2026-10-19T14:20:00.000Z",
            transactionStatus: "completed",
            paymentStatus: "not_implemented",
            deliveryStatus: "not_implemented",
            createdAt: "2026-10-19T14:20:00.000Z",
            updatedAt: "2026-10-22T11:00:00.000Z",
        },
        {
            _id: "demo-txn-05",
            transactionId: "TXN-2026-000074",
            requestId: null,
            factoryId: factory,
            supplierId: sup("demo-sup-04"),
            sparePartId: toRawPart(part("demo-part-05")),
            industryId: food,
            componentCategory: "Stainless-steel pumps",
            quantity: 2,
            unitPrice: 9200,
            totalAmount: 18400,
            transactionDate: "2026-09-28T11:45:00.000Z",
            transactionStatus: "completed",
            paymentStatus: "not_implemented",
            deliveryStatus: "not_implemented",
            createdAt: "2026-09-28T11:45:00.000Z",
            updatedAt: "2026-10-01T16:10:00.000Z",
        },
        {
            _id: "demo-txn-06",
            transactionId: "TXN-2026-000063",
            requestId: null,
            factoryId: factory,
            supplierId: sup("demo-sup-02"),
            sparePartId: toRawPart(part("demo-part-10")),
            industryId: agro,
            componentCategory: "Milling blades",
            quantity: 3,
            unitPrice: 4950,
            totalAmount: 14850,
            transactionDate: "2026-08-14T10:15:00.000Z",
            transactionStatus: "completed",
            paymentStatus: "not_implemented",
            deliveryStatus: "not_implemented",
            createdAt: "2026-08-14T10:15:00.000Z",
            updatedAt: "2026-08-16T09:30:00.000Z",
        },
    ];
}
function createInitialStore() {
    const industries = allDemoIndustries();
    const session = createDemoSession("factory");
    const factory = session.profile;
    const suppliers = buildDemoSuppliers(industries);
    const parts = buildDemoParts(industries, suppliers);
    const requests = buildInitialRequests(factory, suppliers, parts, industries);
    const transactions = buildInitialTransactions(factory, suppliers, parts, requests, industries);
    return {
        profile: factory,
        savedSupplierIds: ["demo-sup-01", "demo-sup-02", "demo-sup-04"],
        requests,
        transactions,
    };
}
function readStore() {
    if (typeof window === "undefined")
        return createInitialStore();
    try {
        const raw = window.localStorage.getItem(DEMO_STORE_KEY);
        if (!raw) {
            const fresh = createInitialStore();
            window.localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(fresh));
            return fresh;
        }
        return JSON.parse(raw);
    }
    catch {
        return createInitialStore();
    }
}
function writeStore(store) {
    if (typeof window === "undefined")
        return;
    try {
        window.localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(store));
    }
    catch {
        // Ignore storage quota errors in demo mode
    }
}
export function getDemoCatalogData() {
    const industries = allDemoIndustries();
    const suppliers = buildDemoSuppliers(industries);
    const parts = buildDemoParts(industries, suppliers);
    return { industries, suppliers, parts };
}
export function getDemoFactoryProfile() {
    return readStore().profile;
}
export function updateDemoFactoryProfile(input) {
    const store = readStore();
    const industries = allDemoIndustries();
    const nextIndustries = input.industries
        ? industries.filter((ind) => input.industries.includes(ind._id))
        : store.profile.industries;
    const updated = {
        ...store.profile,
        ...(input.companyName !== undefined ? { companyName: input.companyName } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.machinery !== undefined ? { machinery: input.machinery } : {}),
        ...(input.address !== undefined ? { address: input.address } : {}),
        ...(input.city !== undefined ? { city: input.city } : {}),
        ...(input.state !== undefined ? { state: input.state } : {}),
        ...(input.pinCode !== undefined ? { pinCode: input.pinCode } : {}),
        ...(input.coordinates !== undefined ? { location: { type: "Point", coordinates: input.coordinates } } : {}),
        ...(input.industries !== undefined ? { industries: nextIndustries } : {}),
        ...(input.procurementPreferences !== undefined
            ? {
                procurementPreferences: {
                    ...store.profile.procurementPreferences,
                    ...input.procurementPreferences,
                },
            }
            : {}),
        updatedAt: new Date().toISOString(),
    };
    store.profile = updated;
    writeStore(store);
    return updated;
}
export function queryDemoParts(params = {}) {
    const { parts } = getDemoCatalogData();
    const categories = Array.from(new Set(parts.map((p) => p.componentCategory))).sort();
    const brands = Array.from(new Set(parts.map((p) => p.manufacturer))).sort();
    const q = params.q?.trim().toLowerCase() ?? "";
    let filtered = parts.filter((part) => {
        if (q) {
            const hay = [
                part.name,
                part.partNumber,
                part.manufacturer,
                part.componentCategory,
                part.description,
                ...part.machineryCategories,
            ]
                .join(" ")
                .toLowerCase();
            if (!hay.includes(q))
                return false;
        }
        if (params.industryId && !part.industryIds.some((ind) => ind._id === params.industryId))
            return false;
        if (params.componentCategory && part.componentCategory !== params.componentCategory)
            return false;
        if (params.supplierType && part.supplierId.supplierType !== params.supplierType)
            return false;
        if (params.brand && part.manufacturer !== params.brand)
            return false;
        if (typeof params.minPrice === "number" && part.price < params.minPrice)
            return false;
        if (typeof params.maxPrice === "number" && part.price > params.maxPrice)
            return false;
        if (params.availabilityStatus && part.availabilityStatus !== params.availabilityStatus)
            return false;
        if (params.condition && part.condition !== params.condition)
            return false;
        if (params.city && !part.supplierId.city.toLowerCase().includes(params.city.trim().toLowerCase()))
            return false;
        if (params.state && !part.supplierId.state.toLowerCase().includes(params.state.trim().toLowerCase()))
            return false;
        if (params.verifiedOnly && part.supplierId.verificationStatus !== "verified")
            return false;
        if (typeof params.radiusKm === "number" && typeof part.distanceKm === "number" && part.distanceKm > params.radiusKm) {
            return false;
        }
        return true;
    });
    if (params.sort === "price_asc")
        filtered = [...filtered].sort((a, b) => a.price - b.price);
    else if (params.sort === "price_desc")
        filtered = [...filtered].sort((a, b) => b.price - a.price);
    else if (params.sort === "distance")
        filtered = [...filtered].sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.max(1, params.limit ?? 12);
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const slice = filtered.slice((page - 1) * limit, page * limit);
    return {
        success: true,
        data: slice,
        pagination: { page, limit, total, totalPages },
        facets: { categories, brands },
    };
}
export function queryDemoSuppliers(params = {}) {
    const { suppliers } = getDemoCatalogData();
    const q = params.search?.trim().toLowerCase() ?? "";
    let filtered = suppliers.filter((sup) => {
        if (q) {
            const hay = [
                sup.businessName,
                sup.description ?? "",
                sup.city,
                sup.state,
                ...sup.brandsSupported,
                ...sup.componentCategories,
                ...sup.machinerySupported,
            ]
                .join(" ")
                .toLowerCase();
            if (!hay.includes(q))
                return false;
        }
        if (params.industryId && !sup.industriesServed.some((ind) => ind._id === params.industryId))
            return false;
        if (params.supplierType && sup.supplierType !== params.supplierType)
            return false;
        if (params.category && !sup.componentCategories.includes(params.category))
            return false;
        if (params.brand && !sup.brandsSupported.includes(params.brand))
            return false;
        if (params.city && !sup.city.toLowerCase().includes(params.city.trim().toLowerCase()))
            return false;
        if (params.state && !sup.state.toLowerCase().includes(params.state.trim().toLowerCase()))
            return false;
        if (params.verified && sup.verificationStatus !== "verified")
            return false;
        if (typeof params.radiusKm === "number" && typeof sup.distanceKm === "number" && sup.distanceKm > params.radiusKm) {
            return false;
        }
        return true;
    });
    if (params.sort === "alphabetical") {
        filtered = [...filtered].sort((a, b) => a.businessName.localeCompare(b.businessName));
    }
    else if (params.sort === "distance") {
        filtered = [...filtered].sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    }
    else {
        filtered = [...filtered].sort((a, b) => {
            if (a.verificationStatus === "verified" && b.verificationStatus !== "verified")
                return -1;
            if (a.verificationStatus !== "verified" && b.verificationStatus === "verified")
                return 1;
            return (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
        });
    }
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.max(1, params.limit ?? 12);
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const slice = filtered.slice((page - 1) * limit, page * limit);
    return {
        success: true,
        data: slice,
        pagination: { page, limit, total, totalPages },
    };
}
export function getDemoSupplierDetail(supplierId) {
    const { suppliers, parts } = getDemoCatalogData();
    const supplier = suppliers.find((s) => s._id === supplierId);
    if (!supplier)
        return null;
    return {
        supplier,
        listings: parts.filter((p) => p.supplierId._id === supplierId),
    };
}
export function listDemoSavedSuppliers() {
    const store = readStore();
    const { suppliers } = getDemoCatalogData();
    return store.savedSupplierIds
        .map((id) => suppliers.find((s) => s._id === id))
        .filter((s) => Boolean(s))
        .map((supplier, idx) => ({
        _id: `demo-saved-${supplier._id}`,
        factoryId: store.profile._id,
        supplierId: supplier._id,
        supplier,
        createdAt: new Date(Date.UTC(2026, 10, 12 + idx)).toISOString(),
    }));
}
export function toggleDemoSavedSupplier(supplierId, save) {
    const store = readStore();
    const set = new Set(store.savedSupplierIds);
    if (save)
        set.add(supplierId);
    else
        set.delete(supplierId);
    store.savedSupplierIds = Array.from(set);
    writeStore(store);
}
export function queryDemoRequests(params = {}) {
    const store = readStore();
    const scopedByIndustry = params.industryId
        ? store.requests.filter((r) => r.industryId._id === params.industryId)
        : store.requests;
    const counts = {
        all: scopedByIndustry.length,
        pending: 0,
        quoted: 0,
        accepted: 0,
        processing: 0,
        completed: 0,
        rejected: 0,
        cancelled: 0,
    };
    for (const req of scopedByIndustry) {
        counts[req.status] += 1;
    }
    const filtered = params.status
        ? scopedByIndustry.filter((r) => r.status === params.status)
        : scopedByIndustry;
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.max(1, params.limit ?? 10);
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
        data: filtered.slice((page - 1) * limit, page * limit),
        pagination: { page, limit, total, totalPages },
        counts,
    };
}
export function createDemoRequest(input) {
    const store = readStore();
    const { parts, industries } = getDemoCatalogData();
    const part = parts.find((p) => p._id === input.sparePartId);
    if (!part)
        throw new Error("Spare part not found in demo catalogue.");
    const now = new Date().toISOString();
    const number = 149 + store.requests.length;
    const created = {
        _id: `demo-req-${Date.now()}`,
        requestId: `REQ-2026-000${number}`,
        factoryId: store.profile,
        supplierId: part.supplierId,
        sparePartId: {
            ...part,
            supplierId: part.supplierId._id,
            industryIds: part.industryIds.map((ind) => ind._id),
        },
        industryId: part.industryIds[0] ?? industries[0],
        quantity: input.quantity,
        targetPrice: input.targetPrice,
        deliveryLocation: input.deliveryLocation,
        requiredDeliveryDate: input.requiredDeliveryDate,
        additionalRequirements: input.additionalRequirements,
        status: "pending",
        statusHistory: [
            {
                status: "pending",
                changedBy: store.profile.userId,
                note: `Requested ${input.quantity} unit(s) in demo workspace.`,
                changedAt: now,
            },
        ],
        createdAt: now,
        updatedAt: now,
    };
    store.requests = [created, ...store.requests];
    writeStore(store);
    return created;
}
export function cancelDemoRequest(id, note) {
    const store = readStore();
    const now = new Date().toISOString();
    let updated = null;
    store.requests = store.requests.map((req) => {
        if (req._id !== id)
            return req;
        const nextStatus = "cancelled";
        updated = {
            ...req,
            status: nextStatus,
            statusHistory: [
                ...req.statusHistory,
                {
                    status: nextStatus,
                    changedBy: store.profile.userId,
                    note: note?.trim() || "Cancelled by factory procurement team.",
                    changedAt: now,
                },
            ],
            updatedAt: now,
        };
        return updated;
    });
    if (!updated)
        throw new Error("Request not found.");
    writeStore(store);
    return updated;
}
export function queryDemoTransactions(params = {}) {
    const store = readStore();
    const filtered = store.transactions.filter((txn) => {
        if (params.industryId && txn.industryId._id !== params.industryId)
            return false;
        if (params.category && txn.componentCategory !== params.category)
            return false;
        if (params.status && txn.transactionStatus !== params.status)
            return false;
        if (params.counterpartyId && txn.supplierId._id !== params.counterpartyId)
            return false;
        if (params.fromDate) {
            const from = new Date(params.fromDate).getTime();
            if (!Number.isNaN(from) && new Date(txn.transactionDate).getTime() < from)
                return false;
        }
        if (params.toDate) {
            const to = new Date(params.toDate).getTime() + 86_399_999;
            if (!Number.isNaN(to) && new Date(txn.transactionDate).getTime() > to)
                return false;
        }
        return true;
    });
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.max(1, params.limit ?? 10);
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
        success: true,
        data: filtered.slice((page - 1) * limit, page * limit),
        pagination: { page, limit, total, totalPages },
    };
}
export function getDemoFactoryAnalytics(industryId) {
    const store = readStore();
    const requests = industryId
        ? store.requests.filter((r) => r.industryId._id === industryId)
        : store.requests;
    const txns = (industryId
        ? store.transactions.filter((t) => t.industryId._id === industryId)
        : store.transactions).filter((t) => t.transactionStatus !== "cancelled");
    const counts = {
        all: requests.length,
        pending: 0,
        quoted: 0,
        accepted: 0,
        processing: 0,
        completed: 0,
        rejected: 0,
        cancelled: 0,
    };
    for (const req of requests)
        counts[req.status] += 1;
    const totalSpend = txns.reduce((sum, t) => sum + t.totalAmount, 0);
    const confirmedTransactions = txns.length;
    const averageOrderValue = confirmedTransactions > 0 ? Math.round(totalSpend / confirmedTransactions) : 0;
    const byIndustryMap = new Map();
    const byCategoryMap = new Map();
    const bySupplierMap = new Map();
    for (const t of txns) {
        byIndustryMap.set(t.industryId.name, (byIndustryMap.get(t.industryId.name) ?? 0) + t.totalAmount);
        byCategoryMap.set(t.componentCategory, (byCategoryMap.get(t.componentCategory) ?? 0) + t.totalAmount);
        bySupplierMap.set(t.supplierId.businessName, (bySupplierMap.get(t.supplierId.businessName) ?? 0) + t.totalAmount);
    }
    return {
        totalRequests: requests.length,
        requestStatusCounts: counts,
        confirmedTransactions,
        totalSpend,
        averageOrderValue,
        topParts: [
            {
                sparePartId: "demo-part-04",
                name: "IE3 Three-Phase Motor 2 HP (1.5 kW, B3)",
                partNumber: "IE3-2HP-B3",
                componentCategory: "Industrial motors",
                quantity: 2,
                orders: 1,
                spend: 29700,
            },
            {
                sparePartId: "demo-part-06",
                name: "Helical Gearbox Ratio 15:1 (Reconditioned)",
                partNumber: "GBX-15-RC",
                componentCategory: "Gearboxes",
                quantity: 1,
                orders: 1,
                spend: 28500,
            },
            {
                sparePartId: "demo-part-01",
                name: "Deep Groove Ball Bearing 6205-2RS",
                partNumber: "6205-2RS",
                componentCategory: "Bearings",
                quantity: 20,
                orders: 1,
                spend: 12400,
            },
        ],
        spendByIndustry: Array.from(byIndustryMap, ([label, value]) => ({ label, value })),
        spendByCategory: Array.from(byCategoryMap, ([label, value]) => ({ label, value })),
        monthlySpendTrend: [
            { month: "2026-08", label: "Aug", value: 14850, volume: 1 },
            { month: "2026-09", label: "Sep", value: 18400, volume: 1 },
            { month: "2026-10", label: "Oct", value: 29700, volume: 1 },
            { month: "2026-11", label: "Nov", value: 12400, volume: 1 },
            { month: "2026-12", label: "Dec", value: 40050, volume: 2 },
        ],
        supplierDistribution: Array.from(bySupplierMap, ([label, value]) => ({ label, value })),
    };
}
export function getDemoReorderRecommendations(industryNameFilter) {
    const all = [
        {
            sparePart: {
                _id: "demo-part-01",
                name: "Deep Groove Ball Bearing 6205-2RS",
                partNumber: "6205-2RS",
                componentCategory: "Bearings",
                manufacturer: "SKF",
                supplierId: "demo-sup-01",
                price: 640,
                currency: "INR",
                condition: "new",
            },
            industryName: "Agriculture and Agro Processing",
            history: {
                confirmedTransactions: 4,
                lastPurchaseDate: "2026-11-24T13:10:00.000Z",
                averageIntervalDays: 32,
            },
            prediction: {
                predictedReorderDate: "2026-12-26T00:00:00.000Z",
                daysUntilReorder: 8,
                predictedQuantityRange: { expected: 18, min: 14, max: 24 },
                estimatedExpenditure: 11520,
                confidence: "high",
                disclaimer: "AI Estimate — Not a Guaranteed Order",
            },
            explanation: "Ordered every ~32 days across 4 confirmed purchases; next consumption cycle approaches in 8 days.",
        },
        {
            sparePart: {
                _id: "demo-part-07",
                name: "Mechanical Pump Seal 45 mm SiC/Carbon",
                partNumber: "MS-45-SIC",
                componentCategory: "Seals",
                manufacturer: "EagleBurgmann",
                supplierId: "demo-sup-04",
                price: 3850,
                currency: "INR",
                condition: "new",
            },
            industryName: "Food and Beverage Processing",
            history: {
                confirmedTransactions: 3,
                lastPurchaseDate: "2026-12-12T10:05:00.000Z",
                averageIntervalDays: 45,
            },
            prediction: {
                predictedReorderDate: "2027-01-26T00:00:00.000Z",
                daysUntilReorder: 39,
                predictedQuantityRange: { expected: 3, min: 2, max: 4 },
                estimatedExpenditure: 11550,
                confidence: "medium",
                disclaimer: "AI Estimate — Not a Guaranteed Order",
            },
            explanation: "Average 45-day seal replacement cadence across dairy pasteuriser CIP cycles.",
        },
    ];
    const data = industryNameFilter ? all.filter((item) => item.industryName === industryNameFilter) : all;
    return {
        success: true,
        hasSufficientData: true,
        minimumTransactionsRequired: 3,
        data,
    };
}
