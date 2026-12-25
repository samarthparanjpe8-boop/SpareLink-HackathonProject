/**
 * Centralised route paths (section 2.3) and role-aware navigation (sections
 * 7.1 and 8.1). Every route in the spec is preserved as a Next.js App Router URL.
 */
export const PUBLIC_ROUTES = {
    home: "/",
    industries: "/industries",
    industryDetail: (slug) => `/industries/${encodeURIComponent(slug)}`,
    suppliers: "/suppliers",
    supplierProfile: (id) => `/suppliers/${encodeURIComponent(id)}`,
    /** Public parts preview — live search results for visitors. */
    parts: "/parts",
    partDetail: (id) => `/parts/${encodeURIComponent(id)}`,
    intelligence: "/#intelligence",
    assistant: "/#assistant",
};
export const AUTH_ROUTES = {
    login: "/login",
    registerFactory: "/register/factory",
    registerSupplier: "/register/supplier",
    forgotPassword: "/forgot-password",
    resetPassword: (token) => `/reset-password/${encodeURIComponent(token)}`,
};
export const FACTORY_ROUTES = {
    overview: "/factory/overview",
    parts: "/factory/parts",
    industries: "/factory/industries",
    suppliers: "/factory/suppliers",
    requests: "/factory/requests",
    transactions: "/factory/transactions",
    intelligence: "/factory/intelligence",
    assistant: "/factory/assistant",
    sparebucks: "/factory/sparebucks",
    sparebucksAddFunds: "/factory/sparebucks/add-funds",
    sparebucksTransactions: "/factory/sparebucks/transactions",
    sparebucksTransactionDetail: (id) => `/factory/sparebucks/transactions/${encodeURIComponent(id)}`,
    savedSuppliers: "/factory/saved-suppliers",
    profile: "/factory/profile",
    settings: "/factory/settings",
};
export const SUPPLIER_ROUTES = {
    overview: "/supplier/overview",
    inventory: "/supplier/inventory",
    addProduct: "/supplier/inventory/new",
    editProduct: (id) => `/supplier/inventory/${encodeURIComponent(id)}/edit`,
    requests: "/supplier/requests",
    industries: "/supplier/industries",
    customers: "/supplier/customers",
    transactions: "/supplier/transactions",
    intelligence: "/supplier/intelligence",
    assistant: "/supplier/assistant",
    sparebucks: "/supplier/sparebucks",
    sparebucksAddFunds: "/supplier/sparebucks/add-funds",
    sparebucksTransactions: "/supplier/sparebucks/transactions",
    sparebucksTransactionDetail: (id) => `/supplier/sparebucks/transactions/${encodeURIComponent(id)}`,
    sparebucksDealer: "/supplier/sparebucks/dealer",
    sparebucksBankAccounts: "/supplier/sparebucks/bank-accounts",
    analytics: "/supplier/analytics",
    profile: "/supplier/profile",
    settings: "/supplier/settings",
};
export const ROUTES = {
    public: PUBLIC_ROUTES,
    auth: AUTH_ROUTES,
    factory: FACTORY_ROUTES,
    supplier: SUPPLIER_ROUTES,
};
/** Landing route for a role after login or when a guard blocks cross-role access. */
export function roleHome(role) {
    switch (role) {
        case "factory":
            return FACTORY_ROUTES.overview;
        case "supplier":
            return SUPPLIER_ROUTES.overview;
        default:
            return PUBLIC_ROUTES.home;
    }
}
/** Factory dashboard sidebar, in spec order (section 7.1). */
export const FACTORY_NAV_ITEMS = [
    { label: "Overview", href: FACTORY_ROUTES.overview, icon: "LayoutDashboard" },
    { label: "Find Spare Parts", href: FACTORY_ROUTES.parts, icon: "Search" },
    { label: "Industries", href: FACTORY_ROUTES.industries, icon: "Layers" },
    { label: "Suppliers", href: FACTORY_ROUTES.suppliers, icon: "Building2" },
    { label: "My Requests", href: FACTORY_ROUTES.requests, icon: "ClipboardList" },
    { label: "Transaction History", href: FACTORY_ROUTES.transactions, icon: "ReceiptText" },
    { label: "SpareLink Intelligence", href: FACTORY_ROUTES.intelligence, icon: "LineChart" },
    { label: "AI Assistant", href: FACTORY_ROUTES.assistant, icon: "MessageSquareText" },
    { label: "SpareBucks Wallet", href: FACTORY_ROUTES.sparebucks, icon: "Wallet", matchPrefix: "/factory/sparebucks" },
    { label: "Saved Suppliers", href: FACTORY_ROUTES.savedSuppliers, icon: "Bookmark" },
    { label: "Profile", href: FACTORY_ROUTES.profile, icon: "Building" },
    { label: "Settings", href: FACTORY_ROUTES.settings, icon: "Settings" },
];
/** Supplier dashboard sidebar, in spec order (section 8.1). */
export const SUPPLIER_NAV_ITEMS = [
    { label: "Overview", href: SUPPLIER_ROUTES.overview, icon: "LayoutDashboard" },
    { label: "Inventory", href: SUPPLIER_ROUTES.inventory, icon: "Package", matchPrefix: "/supplier/inventory" },
    { label: "Add Product", href: SUPPLIER_ROUTES.addProduct, icon: "PackagePlus" },
    { label: "Incoming Requests", href: SUPPLIER_ROUTES.requests, icon: "Inbox" },
    { label: "Industry Categories", href: SUPPLIER_ROUTES.industries, icon: "Layers" },
    { label: "Customers", href: SUPPLIER_ROUTES.customers, icon: "Users" },
    { label: "Transaction History", href: SUPPLIER_ROUTES.transactions, icon: "ReceiptText" },
    { label: "SpareLink Intelligence", href: SUPPLIER_ROUTES.intelligence, icon: "LineChart" },
    { label: "AI Assistant", href: SUPPLIER_ROUTES.assistant, icon: "MessageSquareText" },
    { label: "SpareBucks Wallet", href: SUPPLIER_ROUTES.sparebucks, icon: "Wallet", matchPrefix: "/supplier/sparebucks" },
    { label: "Business Profile", href: SUPPLIER_ROUTES.profile, icon: "Building" },
    { label: "Analytics", href: SUPPLIER_ROUTES.analytics, icon: "ChartColumn" },
    { label: "Settings", href: SUPPLIER_ROUTES.settings, icon: "Settings" },
];
export function navItemsForRole(role) {
    if (role === "factory")
        return FACTORY_NAV_ITEMS;
    if (role === "supplier")
        return SUPPLIER_NAV_ITEMS;
    return [];
}
/** Public navbar links (section 5.1). */
export const PUBLIC_NAV_ITEMS = [
    { label: "Industries", href: PUBLIC_ROUTES.industries },
    { label: "Suppliers", href: PUBLIC_ROUTES.suppliers },
    { label: "SpareLink Intelligence", href: PUBLIC_ROUTES.intelligence },
    { label: "AI Assistant", href: PUBLIC_ROUTES.assistant },
];
