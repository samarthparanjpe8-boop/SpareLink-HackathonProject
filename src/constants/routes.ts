/**
 * Centralised route paths (section 2.3) and role-aware navigation (sections
 * 7.1 and 8.1). Every route in the spec is preserved as a Next.js App Router URL.
 */

import type { Role } from "@/types";

export const PUBLIC_ROUTES = {
  home: "/",
  industries: "/industries",
  industryDetail: (slug: string) => `/industries/${encodeURIComponent(slug)}`,
  suppliers: "/suppliers",
  supplierProfile: (id: string) => `/suppliers/${encodeURIComponent(id)}`,
  /** Public parts preview — live search results for visitors. */
  parts: "/parts",
  partDetail: (id: string) => `/parts/${encodeURIComponent(id)}`,
  intelligence: "/#intelligence",
  assistant: "/#assistant",
} as const;

export const AUTH_ROUTES = {
  login: "/login",
  registerFactory: "/register/factory",
  registerSupplier: "/register/supplier",
  forgotPassword: "/forgot-password",
  resetPassword: (token: string) => `/reset-password/${encodeURIComponent(token)}`,
} as const;

export const FACTORY_ROUTES = {
  overview: "/factory/overview",
  parts: "/factory/parts",
  industries: "/factory/industries",
  suppliers: "/factory/suppliers",
  requests: "/factory/requests",
  transactions: "/factory/transactions",
  intelligence: "/factory/intelligence",
  assistant: "/factory/assistant",
  savedSuppliers: "/factory/saved-suppliers",
  profile: "/factory/profile",
  settings: "/factory/settings",
} as const;

export const SUPPLIER_ROUTES = {
  overview: "/supplier/overview",
  inventory: "/supplier/inventory",
  addProduct: "/supplier/inventory/new",
  editProduct: (id: string) => `/supplier/inventory/${encodeURIComponent(id)}/edit`,
  requests: "/supplier/requests",
  industries: "/supplier/industries",
  customers: "/supplier/customers",
  transactions: "/supplier/transactions",
  intelligence: "/supplier/intelligence",
  assistant: "/supplier/assistant",
  analytics: "/supplier/analytics",
  profile: "/supplier/profile",
  settings: "/supplier/settings",
} as const;

export const ROUTES = {
  public: PUBLIC_ROUTES,
  auth: AUTH_ROUTES,
  factory: FACTORY_ROUTES,
  supplier: SUPPLIER_ROUTES,
} as const;

/** Landing route for a role after login or when a guard blocks cross-role access. */
export function roleHome(role: Role): string {
  switch (role) {
    case "factory":
      return FACTORY_ROUTES.overview;
    case "supplier":
      return SUPPLIER_ROUTES.overview;
    default:
      return PUBLIC_ROUTES.home;
  }
}

export interface NavItem {
  label: string;
  href: string;
  /** Lucide icon key — resolved by the sidebar so constants stay serialisable. */
  icon: string;
  /** Optional match prefix when the item owns nested routes (e.g. /supplier/inventory/new). */
  matchPrefix?: string;
}

/** Factory dashboard sidebar, in spec order (section 7.1). */
export const FACTORY_NAV_ITEMS: readonly NavItem[] = [
  { label: "Overview", href: FACTORY_ROUTES.overview, icon: "LayoutDashboard" },
  { label: "Find Spare Parts", href: FACTORY_ROUTES.parts, icon: "Search" },
  { label: "Industries", href: FACTORY_ROUTES.industries, icon: "Layers" },
  { label: "Suppliers", href: FACTORY_ROUTES.suppliers, icon: "Building2" },
  { label: "My Requests", href: FACTORY_ROUTES.requests, icon: "ClipboardList" },
  { label: "Transaction History", href: FACTORY_ROUTES.transactions, icon: "ReceiptText" },
  { label: "SpareLink Intelligence", href: FACTORY_ROUTES.intelligence, icon: "LineChart" },
  { label: "AI Assistant", href: FACTORY_ROUTES.assistant, icon: "MessageSquareText" },
  { label: "Saved Suppliers", href: FACTORY_ROUTES.savedSuppliers, icon: "Bookmark" },
  { label: "Profile", href: FACTORY_ROUTES.profile, icon: "Building" },
  { label: "Settings", href: FACTORY_ROUTES.settings, icon: "Settings" },
] as const;

/** Supplier dashboard sidebar, in spec order (section 8.1). */
export const SUPPLIER_NAV_ITEMS: readonly NavItem[] = [
  { label: "Overview", href: SUPPLIER_ROUTES.overview, icon: "LayoutDashboard" },
  { label: "Inventory", href: SUPPLIER_ROUTES.inventory, icon: "Package", matchPrefix: "/supplier/inventory" },
  { label: "Add Product", href: SUPPLIER_ROUTES.addProduct, icon: "PackagePlus" },
  { label: "Incoming Requests", href: SUPPLIER_ROUTES.requests, icon: "Inbox" },
  { label: "Industry Categories", href: SUPPLIER_ROUTES.industries, icon: "Layers" },
  { label: "Customers", href: SUPPLIER_ROUTES.customers, icon: "Users" },
  { label: "Transaction History", href: SUPPLIER_ROUTES.transactions, icon: "ReceiptText" },
  { label: "SpareLink Intelligence", href: SUPPLIER_ROUTES.intelligence, icon: "LineChart" },
  { label: "AI Assistant", href: SUPPLIER_ROUTES.assistant, icon: "MessageSquareText" },
  { label: "Business Profile", href: SUPPLIER_ROUTES.profile, icon: "Building" },
  { label: "Analytics", href: SUPPLIER_ROUTES.analytics, icon: "ChartColumn" },
  { label: "Settings", href: SUPPLIER_ROUTES.settings, icon: "Settings" },
] as const;

export function navItemsForRole(role: Role): readonly NavItem[] {
  if (role === "factory") return FACTORY_NAV_ITEMS;
  if (role === "supplier") return SUPPLIER_NAV_ITEMS;
  return [];
}

/** Public navbar links (section 5.1). */
export const PUBLIC_NAV_ITEMS: readonly { label: string; href: string }[] = [
  { label: "Industries", href: PUBLIC_ROUTES.industries },
  { label: "Suppliers", href: PUBLIC_ROUTES.suppliers },
  { label: "SpareLink Intelligence", href: PUBLIC_ROUTES.intelligence },
  { label: "AI Assistant", href: PUBLIC_ROUTES.assistant },
] as const;
