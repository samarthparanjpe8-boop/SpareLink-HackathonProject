/**
 * Demo sign-in fixtures.
 *
 * The real auth flow talks to POST /auth/login and GET /auth/me. When the API
 * is not running, the login page offers two clearly-labelled demo accounts
 * (factory and supplier) so role guards, the dashboard shell, industry
 * switching and logout can be exercised end to end.
 *
 * A demo session stores a `demo:<role>` token under the same `sparelink_token`
 * key as a real JWT — services still resolve normally, but NotificationProvider
 * skips live polling for demo sessions. Nothing here is ever sent to the API as
 * verified data.
 */

import { INDUSTRY_BY_SLUG } from "@/constants/industries";
import type {
  AuthResponse,
  FactoryProfile,
  Industry,
  Role,
  SupplierProfile,
  User,
} from "@/types";

export type DemoRole = Extract<Role, "factory" | "supplier">;

export const DEMO_TOKEN_PREFIX = "demo:";

/** Demo sign-in is opt-out via NEXT_PUBLIC_AUTH_DEMO_MODE=false. */
export const DEMO_AUTH_ENABLED = process.env.NEXT_PUBLIC_AUTH_DEMO_MODE !== "false";

export function demoTokenFor(role: DemoRole): string {
  return `${DEMO_TOKEN_PREFIX}${role}`;
}

export function isDemoToken(token: string | null | undefined): token is string {
  return typeof token === "string" && token.startsWith(DEMO_TOKEN_PREFIX);
}

export function demoRoleFromToken(token: string | null | undefined): DemoRole | null {
  if (!isDemoToken(token)) return null;
  const role = token.slice(DEMO_TOKEN_PREFIX.length);
  return role === "factory" || role === "supplier" ? role : null;
}

function demoIndustry(slug: string): Industry {
  const seed = INDUSTRY_BY_SLUG[slug];
  if (!seed) throw new Error(`Unknown industry seed for demo account: ${slug}`);
  return {
    _id: `demo-industry-${seed.code.toLowerCase()}`,
    name: seed.name,
    slug: seed.slug,
    description: seed.description,
    icon: seed.icon,
    subcategories: [...seed.subcategories],
    relevantMachinery: [...seed.relevantMachinery],
    componentCategories: [...seed.componentCategories],
    isActive: true,
  };
}

/** Canonical industry documents for demo mode, derived from the 10 seeded verticals. */
export function allDemoIndustries(): Industry[] {
  return Object.values(INDUSTRY_BY_SLUG).map((seed) => demoIndustry(seed.slug));
}

function demoHistory(): { createdAt: string; updatedAt: string } {
  const stamp = new Date().toISOString();
  return { createdAt: stamp, updatedAt: stamp };
}

export function createDemoSession(role: DemoRole): AuthResponse {
  const token = demoTokenFor(role);

  if (role === "factory") {
    const user: User = {
      _id: "demo-user-factory",
      name: "Aarti Kulkarni",
      email: "demo.factory@sparelink.test",
      phone: "+91 98765 40001",
      role: "factory",
      isActive: true,
      ...demoHistory(),
    };
    const profile: FactoryProfile = {
      _id: "demo-profile-factory",
      userId: user._id,
      companyName: "Vidarbha Agro Processing Works",
      description:
        "Rice, flour and dairy processing plant running three shifts out of MIDC Hingna Road, Nagpur.",
      industries: [demoIndustry("agriculture-agro-processing"), demoIndustry("food-beverage-processing")],
      machinery: ["Rice milling line", "Sugar centrifuge", "Dairy pasteuriser"],
      address: "Plot 14, MIDC Hingna Road",
      city: "Nagpur",
      state: "Maharashtra",
      pinCode: "440018",
      location: { type: "Point", coordinates: [78.962, 21.106] },
      procurementPreferences: {
        preferredRadiusKm: 150,
        preferredSupplierTypes: ["oem_supplier", "authorised_dealer", "industrial_distributor"],
        alertLeadDays: 14,
      },
      ...demoHistory(),
    };
    return { token, user, profile };
  }

  const user: User = {
    _id: "demo-user-supplier",
    name: "Imran Shaikh",
    email: "demo.supplier@sparelink.test",
    phone: "+91 98765 40002",
    role: "supplier",
    isActive: true,
    ...demoHistory(),
  };
  const profile: SupplierProfile = {
    _id: "demo-profile-supplier",
    userId: user._id,
    businessName: "Deccan Bearing & Drive Systems",
    description:
      "Authorised dealer for bearings, belts, gearboxes and industrial motors serving process plants across Vidarbha.",
    supplierType: "authorised_dealer",
    industriesServed: [
      demoIndustry("agriculture-agro-processing"),
      demoIndustry("automotive-industry"),
      demoIndustry("general-manufacturing"),
    ],
    machinerySupported: ["Conveyors", "Mills and crushers", "Centrifuges", "Packaging lines"],
    componentCategories: ["Bearings", "Industrial motors", "Gearboxes", "Belts", "Pumps", "Sensors"],
    brandsSupported: ["SKF", "Fenner", "Siemens", "Festo", "ABB"],
    servicesOffered: ["Supply", "Emergency Dispatch", "Installation", "AMC"],
    address: "Shop 7, Industrial Estate, Kamptee Road",
    city: "Nagpur",
    state: "Maharashtra",
    pinCode: "440026",
    location: { type: "Point", coordinates: [79.107, 21.165] },
    verificationStatus: "verified",
    ...demoHistory(),
  };
  return { token, user, profile };
}

export interface DemoAccountSummary {
  role: DemoRole;
  label: string;
  userName: string;
  organisation: string;
  email: string;
  summary: string;
}

/** Copy for the demo access panel on the login page. */
export const DEMO_ACCOUNTS: readonly DemoAccountSummary[] = [
  {
    role: "factory",
    label: "Factory demo",
    userName: "Aarti Kulkarni",
    organisation: "Vidarbha Agro Processing Works",
    email: "demo.factory@sparelink.test",
    summary: "Procurement workspace for an agro-processing plant in Nagpur.",
  },
  {
    role: "supplier",
    label: "Supplier demo",
    userName: "Imran Shaikh",
    organisation: "Deccan Bearing & Drive Systems",
    email: "demo.supplier@sparelink.test",
    summary: "Listings and incoming requests for an authorised dealer in Nagpur.",
  },
];
