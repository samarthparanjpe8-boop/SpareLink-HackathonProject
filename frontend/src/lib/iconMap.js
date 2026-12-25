/**
 * Resolves the serialisable icon keys stored in constants (nav items, industry
 * seeds) to Lucide components. Keeps `constants/` free of React imports.
 */
import { ArrowLeftRight, Bookmark, Building, Building2, Car, ChartColumn, CircleHelp, CircuitBoard, ClipboardList, Factory, FlaskConical, Inbox, Landmark, Layers, LayoutDashboard, LineChart, MessageSquareText, Package, PackagePlus, Printer, ReceiptText, Search, Settings, ShieldCheck, Shirt, TestTube, Tractor, Users, UtensilsCrossed, Wallet, } from "lucide-react";
const ICON_MAP = {
    // Dashboard navigation (sections 7.1 and 8.1)
    LayoutDashboard,
    Search,
    Layers,
    Building2,
    ClipboardList,
    ReceiptText,
    LineChart,
    MessageSquareText,
    Bookmark,
    Building,
    Settings,
    Package,
    PackagePlus,
    Inbox,
    Users,
    ChartColumn,
    Wallet,
    Landmark,
    ShieldCheck,
    ArrowLeftRight,
    // Industry verticals (section 3.2)
    Tractor,
    FlaskConical,
    Car,
    UtensilsCrossed,
    Shirt,
    TestTube,
    Factory,
    CircuitBoard,
    Printer,
};
/** Returns the Lucide icon for a key, or `fallback` when the key is unknown. */
export function resolveIcon(key, fallback = CircleHelp) {
    if (!key)
        return fallback;
    return ICON_MAP[key] ?? fallback;
}
