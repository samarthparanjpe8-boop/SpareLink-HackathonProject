/**
 * Blueprint-style SVG part illustrations — one drawing style per
 * component family. No stock photos, no external images: every thumbnail
 * is generated inline from the part's component category.
 *
 * Visual system (shared by all kinds):
 *   sheet     deep petrol (#0c3034) with a 10 px drafting grid
 *   line-work warm drafting ink (#d9e6e1), 1.4 px, round joins
 *   centre    dash-dot centre lines in muted drafting blue (#7fa9a4)
 *   accents   dimension lines, arrows and callouts in signal orange (#f08a4b)
 */
const INK = "#d9e6e1";
const LINE = "#7fa9a4";
const ORANGE = "#f08a4b";
const BG = "#0c3034";
const KIND_BY_CATEGORY = {
    Bearings: "bearing",
    "Conveyor belts": "belt",
    Belts: "belt",
    "Food-grade belts": "belt",
    "Food/pharma-grade conveyor components": "belt",
    "Industrial motors": "motor",
    Motors: "motor",
    Gearboxes: "gearbox",
    "Transmission components": "gearbox",
    Rollers: "roller",
    "Textile rollers": "roller",
    "Printing cylinders": "roller",
    Pumps: "pump",
    "Stainless-steel pumps": "pump",
    "Chemical-resistant pumps": "pump",
    "Vacuum pumps": "pump",
    Valves: "valve",
    "Industrial valves": "valve",
    "Stainless-steel valves": "valve",
    "Hydraulic valves": "valve",
    "Pneumatic valves": "valve",
    "Pump seals": "seal",
    "Mechanical seals": "seal",
    Seals: "seal",
    "Filtration components": "filter",
    Sensors: "sensor",
    "Pressure sensors": "sensor",
    "Pressure gauges": "gauge",
    "Milling blades": "blade",
    "Cutting blades": "blade",
    "Cutting tools": "tool",
    "Screens and sieves": "screen",
    "Hydraulic cylinders": "cylinder",
    "Hydraulic components": "cylinder",
    "Robotic grippers": "gripper",
    "Industrial relays": "electrical",
    Contactors: "electrical",
    "Circuit protection components": "electrical",
    "PLC components": "electrical",
    Connectors: "electrical",
    "Power supplies": "electrical",
    "Cooling fans": "fan",
    "Cooling systems": "fan",
    "Heating elements": "heater",
    Gaskets: "gasket",
    "Mixing blades": "impeller",
    Mixers: "impeller",
    "Spindle components": "spindle",
    "Loom components": "spindle",
    Needles: "tool",
    "Pneumatic components": "fitting",
    "Corrosion-resistant fittings": "fitting",
    Compressors: "compressor",
    "Refrigeration components": "compressor",
    "Screws and barrels": "tool",
};
const KIND_CODE = {
    bearing: "BRG",
    valve: "VLV",
    belt: "BLT",
    motor: "MTR",
    pump: "PMP",
    roller: "RLR",
    gearbox: "GBX",
    seal: "SEL",
    sensor: "SNS",
    filter: "FLT",
    blade: "BLD",
    screen: "SCR",
    cylinder: "CYL",
    gripper: "GRP",
    electrical: "ELC",
    heater: "HTR",
    fan: "FAN",
    gasket: "GSK",
    impeller: "IMP",
    spindle: "SPD",
    fitting: "FIT",
    gauge: "GGE",
    tool: "TUL",
    compressor: "CMP",
    generic: "PRT",
};
export function illustrationKindForCategory(category) {
    if (category && category in KIND_BY_CATEGORY)
        return KIND_BY_CATEGORY[category];
    const normalized = (category ?? "").toLowerCase();
    if (normalized.includes("bearing"))
        return "bearing";
    if (normalized.includes("belt"))
        return "belt";
    if (normalized.includes("motor"))
        return "motor";
    if (normalized.includes("gear") || normalized.includes("transmission"))
        return "gearbox";
    if (normalized.includes("roller") || normalized.includes("cylinder") && normalized.includes("printing"))
        return "roller";
    if (normalized.includes("pump"))
        return "pump";
    if (normalized.includes("valve"))
        return "valve";
    if (normalized.includes("seal"))
        return "seal";
    if (normalized.includes("filter"))
        return "filter";
    if (normalized.includes("sensor"))
        return "sensor";
    if (normalized.includes("gauge"))
        return "gauge";
    if (normalized.includes("blade"))
        return "blade";
    if (normalized.includes("screen") || normalized.includes("sieve"))
        return "screen";
    if (normalized.includes("fan") || normalized.includes("cooling"))
        return "fan";
    if (normalized.includes("heater") || normalized.includes("heating"))
        return "heater";
    if (normalized.includes("gasket"))
        return "gasket";
    if (normalized.includes("mix") || normalized.includes("impeller"))
        return "impeller";
    if (normalized.includes("spindle") || normalized.includes("loom"))
        return "spindle";
    if (normalized.includes("fitting"))
        return "fitting";
    if (normalized.includes("compressor") || normalized.includes("refrigeration"))
        return "compressor";
    if (normalized.includes("cutting") || normalized.includes("tool") || normalized.includes("needle"))
        return "tool";
    return "generic";
}
/* ------------------------------------------------------------------ */
/* Drawing primitives                                                  */
/* ------------------------------------------------------------------ */
function lg(x1, y1, x2, y2, extra = "") {
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${extra}/>`;
}
function c(cx, cy, r, extra = "") {
    return `<circle cx="${cx}" cy="${cy}" r="${r}" ${extra}/>`;
}
/** Dash-dot centre line. */
function cl(x1, y1, x2, y2) {
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${LINE}" stroke-width="0.7" stroke-dasharray="7 3 1.5 3" opacity="0.7"/>`;
}
function polar(cx, cy, r, deg) {
    const rad = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}
/** Horizontal dimension line with extension ticks and a label above. */
function dimH(x1, x2, y, label) {
    const mid = (x1 + x2) / 2;
    return (`<g stroke="${ORANGE}" stroke-width="0.8" fill="none">` +
        lg(x1, y, x2, y) +
        lg(x1, y - 8, x1, y + 3) +
        lg(x2, y - 8, x2, y + 3) +
        lg(x1 - 2.5, y + 2.5, x1 + 2.5, y - 2.5) +
        lg(x2 - 2.5, y + 2.5, x2 + 2.5, y - 2.5) +
        `</g>` +
        `<text x="${mid}" y="${y - 2.5}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="5.5" letter-spacing="0.6" fill="${ORANGE}">${label}</text>`);
}
/** Vertical dimension line to the right of the component. */
function dimV(x, y1, y2, label) {
    const mid = (y1 + y2) / 2;
    return (`<g stroke="${ORANGE}" stroke-width="0.8" fill="none">` +
        lg(x, y1, x, y2) +
        lg(x - 3, y1, x + 8, y1) +
        lg(x - 3, y2, x + 8, y2) +
        lg(x - 2.5, y1 + 2.5, x + 2.5, y1 - 2.5) +
        lg(x - 2.5, y2 + 2.5, x + 2.5, y2 - 2.5) +
        `</g>` +
        `<text x="${x + 5}" y="${mid + 2}" font-family="ui-monospace, monospace" font-size="5.5" letter-spacing="0.6" fill="${ORANGE}">${label}</text>`);
}
/* ------------------------------------------------------------------ */
/* Per-family drawings (local coordinates inside the 200 x 140 sheet)  */
/* ------------------------------------------------------------------ */
const KINDS = {
    bearing: () => {
        let balls = "";
        for (let i = 0; i < 8; i++) {
            const [x, y] = polar(100, 62, 25, i * 45 + 22.5);
            balls += c(x, y, 4.4);
        }
        return (c(100, 62, 35) +
            c(100, 62, 29, 'stroke-width="0.9"') +
            c(100, 62, 19, 'stroke-width="0.9"') +
            c(100, 62, 13) +
            balls +
            cl(54, 62, 146, 62) +
            cl(100, 16, 100, 108) +
            dimH(65, 135, 118, "ØD") +
            dimV(162, 49, 75, "Ød"));
    },
    valve: () => (lg(40, 64, 66, 64) +
        lg(40, 78, 66, 78) +
        lg(134, 64, 160, 64) +
        lg(134, 78, 160, 78) +
        `<rect x="60" y="53" width="7" height="36" rx="1"/>` +
        `<rect x="133" y="53" width="7" height="36" rx="1"/>` +
        `<path d="M67 56 L88 46 L112 46 L133 56 L133 86 L112 96 L88 96 L67 86 Z"/>` +
        `<rect x="93" y="32" width="14" height="14" rx="1"/>` +
        lg(100, 32, 100, 16) +
        lg(78, 16, 122, 16) +
        c(100, 16, 4) +
        c(100, 71, 8, 'stroke-width="0.9"') +
        cl(44, 71, 160, 71) +
        dimH(67, 133, 114, "FACE-TO-FACE") +
        dimV(162, 53, 89, "DN")),
    belt: () => (`<path d="M70 42 H130 A20 20 0 0 1 130 82 H70 A20 20 0 0 1 70 42 Z" stroke-width="2"/>` +
        c(70, 62, 20) +
        c(130, 62, 20) +
        c(70, 62, 5) +
        c(130, 62, 5) +
        lg(70, 42, 70, 82) +
        lg(130, 42, 130, 82) +
        cl(42, 62, 158, 62) +
        `<path d="M152 96 L164 96 L162 106 L154 106 Z" stroke="${ORANGE}" stroke-width="0.9"/>` +
        lg(158, 90, 158, 96, `stroke="${ORANGE}" stroke-width="0.8"`) +
        dimH(70, 130, 116, "C–C")),
    motor: () => {
        let fins = "";
        for (let x = 72; x <= 124; x += 7)
            fins += lg(x, 46, x, 82, 'stroke-width="0.7" opacity="0.75"');
        return (`<rect x="64" y="40" width="68" height="46" rx="4"/>` +
            `<path d="M64 40 Q54 63 64 86" />` +
            fins +
            `<rect x="88" y="30" width="20" height="10" rx="1"/>` +
            `<rect x="132" y="60" width="24" height="8" rx="1"/>` +
            lg(150, 58, 150, 70) +
            `<path d="M74 86 V94 H88 V86" />` +
            `<path d="M110 86 V94 H124 V86" />` +
            cl(48, 64, 162, 64) +
            dimH(64, 132, 110, "FRAME") +
            dimV(166, 40, 86, "H"));
    },
    pump: () => {
        let vanes = "";
        for (let i = 0; i < 6; i++) {
            const [x1, y1] = polar(96, 64, 9, i * 60);
            const [x2, y2] = polar(96, 64, 21, i * 60 + 24);
            vanes += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} Q${((x1 + x2) / 2 + 3).toFixed(1)} ${((y1 + y2) / 2 - 1).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" stroke-width="1.1"/>`;
        }
        return (c(96, 64, 31) +
            c(96, 64, 25, 'stroke-width="0.7" opacity="0.6"') +
            c(96, 64, 9) +
            vanes +
            `<path d="M118 42 L132 30 L142 38 L128 50" />` +
            lg(136, 34, 148, 26) +
            lg(142, 38, 154, 30) +
            lg(130, 30, 152, 18) +
            `<rect x="70" y="98" width="52" height="6" rx="1"/>` +
            `<path d="M84 95 L96 88 L108 95" stroke-width="1"/>` +
            cl(52, 64, 156, 64) +
            dimH(65, 127, 118, "IMPELLER"));
    },
    roller: () => (`<rect x="56" y="46" width="88" height="36" rx="7"/>` +
        lg(60, 46, 60, 82, 'stroke-width="0.8" opacity="0.7"') +
        lg(140, 46, 140, 82, 'stroke-width="0.8" opacity="0.7"') +
        `<rect x="34" y="59" width="22" height="10" rx="1"/>` +
        `<rect x="144" y="59" width="22" height="10" rx="1"/>` +
        `<path d="M70 82 L78 98 H122 L130 82" stroke-width="0.9" opacity="0.8"/>` +
        lg(70, 98, 130, 98, 'stroke-width="0.9"') +
        cl(26, 64, 172, 64) +
        dimH(56, 144, 114, "SHELL LENGTH") +
        dimV(176, 46, 82, "Ø")),
    gearbox: () => {
        const bolts = [
            [70, 48],
            [140, 48],
            [70, 86],
            [140, 86],
        ]
            .map(([x, y]) => c(x, y, 1.8))
            .join("");
        return (`<rect x="64" y="40" width="82" height="52" rx="4"/>` +
            bolts +
            c(89, 66, 15) +
            c(89, 66, 5) +
            c(121, 61, 11) +
            c(121, 61, 4) +
            lg(84, 40, 84, 22) +
            lg(94, 40, 94, 22) +
            lg(89, 22, 89, 14) +
            `<rect x="146" y="58" width="18" height="8" rx="1"/>` +
            `<rect x="70" y="92" width="16" height="7" rx="1"/>` +
            `<rect x="124" y="92" width="16" height="7" rx="1"/>` +
            cl(48, 66, 164, 66) +
            dimH(64, 146, 112, "CENTRES") +
            dimV(170, 40, 92, "H"));
    },
    seal: () => {
        let spring = "M80 44";
        for (let i = 0; i < 8; i++) {
            const x = 80 + (i + 1) * 3.5;
            spring += ` L${x} ${i % 2 === 0 ? 62 : 44}`;
        }
        return (`<rect x="40" y="68" width="120" height="12" rx="1"/>` +
            `<path d="M48 80 L54 68 M60 80 L66 68 M72 80 L78 68 M84 80 L90 68 M96 80 L102 68 M108 80 L114 68 M120 80 L126 68 M132 80 L138 68 M144 80 L150 68" stroke-width="0.6" opacity="0.55"/>` +
            `<rect x="64" y="40" width="9" height="28" rx="1"/>` +
            `<path d="${spring}" stroke-width="1.1"/>` +
            `<rect x="110" y="42" width="13" height="26" rx="1"/>` +
            `<rect x="123" y="38" width="9" height="30" rx="1"/>` +
            c(68.5, 63, 2.6, 'stroke-width="1"') +
            c(116.5, 65, 2.6, 'stroke-width="1"') +
            cl(34, 68, 168, 68) +
            dimH(64, 132, 112, "SEAL STACK") +
            dimV(172, 38, 68, "Ø"));
    },
    sensor: () => {
        let threads = "";
        for (let x = 84; x <= 102; x += 4.5)
            threads += lg(x, 54, x + 2, 74, 'stroke-width="0.7" opacity="0.75"');
        return (`<rect x="70" y="52" width="60" height="24" rx="3"/>` +
            `<rect x="62" y="54" width="8" height="20" rx="2"/>` +
            threads +
            `<path d="M104 44 L114 44 L114 84 L104 84 Z" />` +
            `<path d="M130 64 C146 64 146 84 162 84" stroke-width="1.5"/>` +
            c(122, 58, 2.2, `fill="${ORANGE}" stroke="none"`) +
            `<rect x="114" y="44" width="8" height="6" rx="1" stroke-width="0.8"/>` +
            cl(54, 64, 136, 64) +
            dimH(70, 114, 104, "M18 × 1") +
            dimV(174, 52, 76, "M12"));
    },
    filter: () => {
        let pleats = "";
        for (let x = 78; x <= 122; x += 5.5) {
            pleats += `M${x} 38 L${x + 2.75} 90 L${x + 5.5} 38 `;
        }
        return (`<rect x="74" y="30" width="52" height="8" rx="2"/>` +
            `<rect x="74" y="90" width="52" height="8" rx="2"/>` +
            `<path d="${pleats}" stroke-width="0.9" opacity="0.85"/>` +
            `<rect x="93" y="18" width="14" height="12" rx="1"/>` +
            lg(86, 34, 86, 90, 'stroke-width="0.7" opacity="0.5"') +
            lg(100, 30, 100, 98, 'stroke-width="0.7" opacity="0.5"') +
            lg(114, 34, 114, 90, 'stroke-width="0.7" opacity="0.5"') +
            cl(100, 14, 100, 110) +
            dimH(74, 126, 114, "10 in CARTRIDGE") +
            dimV(144, 30, 98, "L"));
    },
    blade: () => {
        let points = "";
        for (let i = 0; i < 18; i++) {
            const [x1, y1] = polar(96, 62, 32, i * 20);
            const [x2, y2] = polar(96, 62, 27, i * 20 + 10);
            points += `${i === 0 ? "M" : "L"}${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} `;
        }
        return (c(96, 62, 28) +
            c(96, 62, 6) +
            `<path d="${points}" stroke-width="1.1"/>` +
            `<rect x="72" y="56" width="6" height="3" rx="0.5" stroke-width="0.8"/>` +
            cl(58, 62, 134, 62) +
            dimH(68, 124, 112, "Ø 350") +
            dimV(148, 34, 90, "Z 24"));
    },
    screen: () => {
        let mesh = "";
        for (let x = 64; x <= 136; x += 6)
            mesh += lg(x, 36, x, 92, 'stroke-width="0.6" opacity="0.7"');
        for (let y = 40; y <= 88; y += 6)
            mesh += lg(58, y, 142, y, 'stroke-width="0.6" opacity="0.7"');
        return (`<rect x="58" y="30" width="84" height="68" rx="2" stroke-width="2"/>` +
            `<rect x="64" y="36" width="72" height="56" stroke-width="0.9"/>` +
            mesh +
            c(58, 30, 1.8) +
            c(142, 30, 1.8) +
            c(58, 98, 1.8) +
            c(142, 98, 1.8) +
            dimH(58, 142, 116, "600 × 450") +
            dimV(160, 30, 98, "MESH"));
    },
    cylinder: () => (`<rect x="56" y="44" width="6" height="40" rx="1"/>` +
        `<rect x="62" y="48" width="70" height="32" rx="2"/>` +
        `<rect x="94" y="50" width="6" height="28" rx="1"/>` +
        `<rect x="100" y="59" width="62" height="10" rx="1"/>` +
        `<rect x="128" y="46" width="9" height="36" rx="1"/>` +
        `<rect x="70" y="38" width="9" height="10" rx="1"/>` +
        `<rect x="110" y="38" width="9" height="10" rx="1"/>` +
        lg(74.5, 38, 74.5, 31) +
        lg(114.5, 38, 114.5, 31) +
        cl(44, 64, 172, 64) +
        dimH(56, 137, 110, "STROKE 300") +
        dimV(180, 44, 84, "Ø63")),
    gripper: () => (`<rect x="76" y="26" width="48" height="12" rx="2"/>` +
        `<rect x="72" y="38" width="56" height="22" rx="3"/>` +
        lg(86, 44, 86, 54, 'stroke-width="0.7" opacity="0.6"') +
        lg(100, 44, 100, 54, 'stroke-width="0.7" opacity="0.6"') +
        lg(114, 44, 114, 54, 'stroke-width="0.7" opacity="0.6"') +
        `<path d="M80 60 L68 94 L78 98 L92 60" />` +
        `<path d="M120 60 L132 94 L122 98 L108 60" />` +
        `<rect x="76" y="84" width="6" height="14" rx="1" stroke-width="0.9"/>` +
        `<rect x="118" y="84" width="6" height="14" rx="1" stroke-width="0.9"/>` +
        c(100, 49, 4, 'stroke-width="0.9"') +
        cl(100, 16, 100, 108) +
        dimH(74, 126, 116, "STROKE 50") +
        dimV(154, 38, 60, "W 25")),
    electrical: () => {
        const terminals = [78, 92, 106, 120]
            .map((x) => c(x, 30, 3.2) + lg(x, 33, x, 42))
            .join("");
        return (`<rect x="66" y="42" width="68" height="48" rx="3"/>` +
            terminals +
            `<rect x="84" y="56" width="32" height="20" rx="2" stroke-width="0.9"/>` +
            lg(84, 76, 116, 56, 'stroke-width="0.8"') +
            c(90, 62, 1.8) +
            c(110, 70, 1.8) +
            c(76, 82, 1.8) +
            c(124, 82, 1.8) +
            lg(72, 48, 128, 48, 'stroke-width="0.6" opacity="0.55"') +
            cl(48, 66, 152, 66) +
            dimH(66, 134, 108, "45 mm") +
            dimV(154, 42, 90, "H"));
    },
    heater: () => (`<path d="M58 34 V62 A14 14 0 0 0 86 62 V34 A14 14 0 0 1 114 34 V62 A14 14 0 0 0 142 62 V34" stroke-width="1.7"/>` +
        c(58, 27, 2.5, 'stroke-width="1"') +
        c(142, 27, 2.5, 'stroke-width="1"') +
        lg(58, 29.5, 58, 34) +
        lg(142, 29.5, 142, 34) +
        lg(86, 34, 86, 38) +
        lg(114, 34, 114, 38) +
        `<path d="M70 84 H130" stroke="${LINE}" stroke-width="0.7" stroke-dasharray="4 3" opacity="0.6"/>` +
        cl(48, 60, 152, 60) +
        dimH(58, 142, 104, "2 kW · 415 V") +
        dimV(162, 34, 76, "Ø8")),
    fan: () => {
        let blades = "";
        for (let i = 0; i < 5; i++) {
            blades += `<ellipse cx="100" cy="46" rx="8.5" ry="15" transform="rotate(${i * 72} 100 62)" stroke-width="1.1"/>`;
        }
        return (c(100, 62, 36) +
            c(100, 62, 31, 'stroke-width="0.7" opacity="0.6"') +
            blades +
            c(100, 62, 8) +
            lg(100, 26, 100, 54, 'stroke-width="0.7" opacity="0.5"') +
            `<rect x="86" y="100" width="8" height="8" rx="1"/>` +
            `<rect x="106" y="100" width="8" height="8" rx="1"/>` +
            cl(48, 62, 152, 62) +
            dimH(64, 136, 118, "Ø 200") +
            dimV(154, 40, 84, "5 BLADE"));
    },
    gasket: () => {
        let holes = "";
        for (let i = 0; i < 8; i++) {
            const [x, y] = polar(100, 62, 26, i * 45);
            holes += c(x, y, 3.6);
        }
        return (c(100, 62, 35) +
            c(100, 62, 31, 'stroke-width="0.7" opacity="0.7"') +
            c(100, 62, 16) +
            holes +
            cl(52, 62, 148, 62) +
            cl(100, 14, 100, 110) +
            dimH(65, 135, 116, "DN 50 · PN16") +
            dimV(152, 27, 97, "Ø174"));
    },
    impeller: () => (`<rect x="93" y="18" width="14" height="10" rx="2"/>` +
        lg(100, 28, 100, 98) +
        `<rect x="92" y="60" width="16" height="14" rx="2"/>` +
        `<path d="M92 64 C78 58 68 66 54 70 C68 78 82 76 92 72 Z" />` +
        `<path d="M108 64 C122 58 132 66 146 70 C132 78 118 76 108 72 Z" />` +
        `<path d="M92 74 C80 82 68 86 60 96 C74 96 86 88 92 80" stroke-width="1.1"/>` +
        `<path d="M108 74 C120 82 132 86 140 96 C126 96 114 88 108 80" stroke-width="1.1"/>` +
        cl(100, 12, 100, 106) +
        dimH(54, 146, 116, "SWEEP Ø 450") +
        dimV(160, 60, 98, "SHAFT Ø")),
    spindle: () => (lg(100, 20, 100, 104) +
        `<rect x="82" y="34" width="36" height="10" rx="2"/>` +
        `<path d="M94 44 H106 L103 96 H97 Z" />` +
        `<ellipse cx="100" cy="56" rx="17" ry="4" stroke-width="0.9"/>` +
        `<ellipse cx="100" cy="80" rx="17" ry="4" stroke-width="0.9"/>` +
        lg(83, 56, 84, 80, 'stroke-width="0.9"') +
        lg(117, 56, 116, 80, 'stroke-width="0.9"') +
        lg(86, 39, 114, 39, 'stroke-width="0.6" opacity="0.6"') +
        lg(88, 42, 112, 42, 'stroke-width="0.6" opacity="0.6"') +
        c(100, 104, 2.4) +
        `<rect x="74" y="26" width="6" height="8" rx="1" stroke-width="0.8"/>` +
        cl(62, 70, 138, 70) +
        dimH(82, 118, 116, "RING 42") +
        dimV(148, 34, 96, "L 220")),
    fitting: () => (`<rect x="54" y="24" width="34" height="6" rx="1"/>` +
        `<path d="M62 30 V64 A28 28 0 0 0 90 92 H136" />` +
        `<path d="M80 30 V64 A12 12 0 0 0 92 76 H136" />` +
        `<rect x="136" y="70" width="6" height="34" rx="1"/>` +
        `<path d="M62 30 L68 36 M68 30 L74 36" stroke-width="0.7" opacity="0.6"/>` +
        cl(48, 62, 104, 62) +
        dimH(62, 136, 118, "DN 50 ELBOW") +
        dimV(156, 30, 76, "R 1.5D")),
    gauge: () => {
        let ticks = "";
        for (let i = 0; i < 12; i++) {
            const [x1, y1] = polar(100, 60, 25, 120 + i * 25);
            const [x2, y2] = polar(100, 60, i % 3 === 0 ? 19 : 22, 120 + i * 25);
            ticks += lg(Number(x1.toFixed(1)), Number(y1.toFixed(1)), Number(x2.toFixed(1)), Number(y2.toFixed(1)), 'stroke-width="0.8"');
        }
        return (c(100, 60, 31) +
            c(100, 60, 26, 'stroke-width="0.7"') +
            ticks +
            `<line x1="100" y1="60" x2="116" y2="46" stroke="${ORANGE}" stroke-width="1.3"/>` +
            c(100, 60, 3, `fill="${ORANGE}" stroke="none"`) +
            `<rect x="94" y="91" width="12" height="10" rx="1"/>` +
            lg(95, 101, 95, 108) +
            lg(105, 101, 105, 108) +
            `<text x="100" y="80" text-anchor="middle" font-family="ui-monospace, monospace" font-size="5" fill="${LINE}">bar</text>` +
            cl(58, 60, 142, 60) +
            dimV(150, 29, 91, "100 mm"));
    },
    tool: () => (`<rect x="90" y="22" width="20" height="34" rx="1"/>` +
        `<path d="M90 56 H110 V92 Q110 100 100 100 Q90 100 90 92 Z" />` +
        `<path d="M90 62 L104 72 M90 72 L104 82 M90 82 L104 92 M110 64 L96 74 M110 74 L96 84 M110 84 L96 94" stroke-width="0.8" opacity="0.8"/>` +
        lg(96, 22, 96, 28, 'stroke-width="0.7" opacity="0.6"') +
        cl(76, 60, 136, 60) +
        dimH(90, 110, 112, "Ø 12") +
        dimV(140, 56, 100, "FLUTE 40")),
    compressor: () => (`<rect x="40" y="76" width="86" height="28" rx="14"/>` +
        `<path d="M52 76 V70 H70 V76" stroke-width="0.9"/>` +
        c(78, 52, 15) +
        c(78, 52, 4) +
        c(126, 52, 19) +
        c(126, 52, 5) +
        lg(78, 37, 78, 30) +
        lg(96, 30, 112, 30) +
        lg(48, 90, 118, 90, 'stroke-width="0.7" opacity="0.55"') +
        `<path d="M93 46 Q98 54 93 62" stroke-width="0.8" opacity="0.7"/>` +
        lg(140, 95, 168, 95) +
        lg(152, 86, 152, 104) +
        cl(32, 66, 172, 66) +
        dimH(78, 126, 118, "DRIVE") +
        dimV(176, 33, 71, "R 19")),
    generic: () => {
        const pts = [];
        for (let i = 0; i < 6; i++) {
            const [x, y] = polar(100, 60, 31, i * 60 - 30);
            pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
        }
        return (`<polygon points="${pts.join(" ")}" />` +
            c(100, 60, 15) +
            c(100, 60, 12, 'stroke-width="0.6" opacity="0.6"') +
            cl(58, 60, 142, 60) +
            cl(100, 16, 100, 104) +
            dimH(73, 127, 112, "AF") +
            dimV(150, 29, 91, "ØD"));
    },
};
export function renderPartIllustration(category, options = {}) {
    const uid = (options.uid ?? "sl").replace(/[^a-zA-Z0-9_-]/g, "");
    const kind = illustrationKindForCategory(category);
    const code = KIND_CODE[kind];
    const body = KINDS[kind]();
    return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 140" width="200" height="140" fill="none">`,
        `<defs>`,
        `<pattern id="${uid}-grid" width="10" height="10" patternUnits="userSpaceOnUse">`,
        `<path d="M10 0H0V10" fill="none" stroke="${LINE}" stroke-width="0.5" opacity="0.18"/>`,
        `</pattern>`,
        `</defs>`,
        `<rect width="200" height="140" fill="${BG}"/>`,
        `<rect width="200" height="140" fill="url(#${uid}-grid)"/>`,
        `<rect x="5" y="5" width="190" height="130" fill="none" stroke="${LINE}" stroke-width="0.7" opacity="0.45"/>`,
        `<path d="M5 13 V5 H13 M187 5 H195 V13 M195 127 V135 H187 M13 135 H5 V127" fill="none" stroke="${LINE}" stroke-width="1.1" opacity="0.85"/>`,
        `<g fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">`,
        body,
        `</g>`,
        `<text x="13" y="128.5" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="6" letter-spacing="1" fill="${LINE}">FIG. ${code}</text>`,
        `<text x="187" y="128.5" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="6" letter-spacing="1" fill="${LINE}" opacity="0.85">SPARELINK · NTS</text>`,
        `</svg>`,
    ].join("");
}
/** Self-contained data URI for use in `<img src>` or mock `images[]`. */
export function getPartIllustrationDataUri(category) {
    return `data:image/svg+xml;utf8,${encodeURIComponent(renderPartIllustration(category, { uid: "sl" }))}`;
}
export const ILLUSTRATION_CATEGORIES = Object.keys(KIND_BY_CATEGORY);
