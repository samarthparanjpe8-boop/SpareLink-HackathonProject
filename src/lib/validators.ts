/**
 * Shared Zod schemas used by React Hook Form (via @hookform/resolvers/zod)
 * and mirrored from the backend contracts. Server validation remains the
 * authority; these prevent malformed requests and give inline field errors.
 */

import { z } from "zod";

import type { SupplierType } from "@/types";

export const SUPPLIER_TYPE_VALUES = [
  "general_dealer",
  "industry_specialised",
  "oem_supplier",
  "industrial_distributor",
  "authorised_dealer",
  "repair_maintenance",
  "refurbished_used",
  "custom_manufacturing",
] as const satisfies readonly SupplierType[];

export const SUPPLIER_SERVICE_VALUES = [
  "Supply",
  "Installation",
  "Repair",
  "Custom Machining",
  "Emergency Dispatch",
  "AMC",
] as const;

/* ------------------------------------------------------------------ */
/* Primitive fields                                                    */
/* ------------------------------------------------------------------ */

const nameField = z
  .string()
  .trim()
  .min(2, "Enter your full name.")
  .max(80, "Name must be 80 characters or fewer.");

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address, e.g. name@company.in."));

const phoneField = z
  .string()
  .trim()
  .regex(/^(\+91[-\s]?)?[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number.");

const passwordField = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Password must be 72 characters or fewer.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/\d/, "Include at least one number.");

const cityField = z.string().trim().min(2, "Enter the city or town.").max(80);
const stateField = z.string().trim().min(2, "Enter the state.").max(80);
const addressField = z
  .string()
  .trim()
  .min(8, "Enter the full street address, including plot or gate number.")
  .max(240);

const pinCodeField = z
  .string()
  .trim()
  .regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit PIN code.");

const coordinatesField = z.tuple([
  z.number().min(-180, "Longitude must be between -180 and 180.").max(180),
  z.number().min(-90, "Latitude must be between -90 and 90.").max(90),
]);

const gstField = z
  .string()
  .trim()
  .toUpperCase()
  .refine(
    (value) => value === "" || /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value),
    "GSTIN must be 15 characters, e.g. 27AABCV1234F1Z5.",
  );

const nonEmptyList = (message: string) => z.array(z.string().trim().min(1)).min(1, message);

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Enter your password."),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const factoryRegistrationSchema = z.object({
  name: nameField,
  email: emailField,
  phone: phoneField,
  password: passwordField,
  confirmPassword: z.string().min(1, "Re-enter your password."),
  companyName: z.string().trim().min(2, "Enter the registered company name.").max(120),
  description: z.string().trim().max(1000).optional(),
  industries: z.array(z.string().min(1)).min(1, "Select at least one industry."),
  machinery: nonEmptyList("Add at least one machine your plant runs."),
  address: addressField,
  city: cityField,
  state: stateField,
  pinCode: pinCodeField,
  coordinates: coordinatesField,
}).refine((values) => values.password === values.confirmPassword, {
  path: ["confirmPassword"],
  message: "Passwords do not match.",
});
export type FactoryRegistrationValues = z.infer<typeof factoryRegistrationSchema>;

export const supplierRegistrationSchema = z.object({
  name: nameField,
  email: emailField,
  phone: phoneField,
  password: passwordField,
  confirmPassword: z.string().min(1, "Re-enter your password."),
  businessName: z.string().trim().min(2, "Enter the business name.").max(120),
  description: z.string().trim().max(1000).optional(),
  supplierType: z.enum(SUPPLIER_TYPE_VALUES, {
    message: "Choose the supplier classification that fits your business.",
  }),
  industriesServed: z.array(z.string().min(1)).min(1, "Select at least one industry you serve."),
  machinerySupported: z.array(z.string().trim().min(1)).default([]),
  componentCategories: nonEmptyList("Add at least one component category you stock."),
  brandsSupported: nonEmptyList("Add at least one brand you support."),
  servicesOffered: nonEmptyList("Select at least one service you offer."),
  address: addressField,
  city: cityField,
  state: stateField,
  pinCode: pinCodeField,
  coordinates: coordinatesField,
  gstNumber: gstField.optional(),
}).refine((values) => values.password === values.confirmPassword, {
  path: ["confirmPassword"],
  message: "Passwords do not match.",
});
export type SupplierRegistrationValues = z.infer<typeof supplierRegistrationSchema>;

export const supplierServicesField = z.enum(SUPPLIER_SERVICE_VALUES);

/* ------------------------------------------------------------------ */
/* Spare parts                                                         */
/* ------------------------------------------------------------------ */

export const partSchema = z
  .object({
    name: z.string().trim().min(3, "Enter the part name.").max(140),
    partNumber: z.string().trim().min(2, "Enter the manufacturer part number.").max(80),
    description: z.string().trim().min(20, "Describe the part in at least 20 characters.").max(2000),
    industryIds: z.array(z.string().min(1)).min(1, "Select at least one industry."),
    machineryCategories: nonEmptyList("Add at least one machine this part fits."),
    componentCategory: z.string().trim().min(2, "Select a component category."),
    manufacturer: z.string().trim().min(2, "Enter the manufacturer or brand."),
    specifications: z.record(z.string(), z.string()),
    images: z.array(z.string()).max(6, "Upload up to 6 images.").optional(),
    price: z.number().min(0, "Price cannot be negative."),
    currency: z.string().default("INR"),
    availableQuantity: z.number().int("Use a whole number.").min(0, "Stock cannot be negative."),
    lowStockThreshold: z.number().int().min(0).default(5),
    minimumOrderQuantity: z.number().int("Use a whole number.").min(1, "MOQ must be at least 1."),
    condition: z.enum(["new", "refurbished", "used"], { message: "Select the part condition." }),
    availabilityStatus: z
      .enum(["in_stock", "low_stock", "out_of_stock", "made_to_order"])
      .optional(),
  })
  .superRefine((values, ctx) => {
    const seen = new Set<string>();
    for (const [key, value] of Object.entries(values.specifications)) {
      if (!key.trim() && !value.trim()) continue;
      if (!key.trim()) {
        ctx.addIssue({ code: "custom", path: ["specifications"], message: "Every specification needs a name." });
        return;
      }
      if (seen.has(key.trim().toLowerCase())) {
        ctx.addIssue({
          code: "custom",
          path: ["specifications"],
          message: `Specification "${key}" is listed twice.`,
        });
        return;
      }
      seen.add(key.trim().toLowerCase());
    }
  });
export type PartFormValues = z.input<typeof partSchema>;

export const stockUpdateSchema = z.object({
  availableQuantity: z.number().int().min(0, "Stock cannot be negative."),
});
export type StockUpdateValues = z.infer<typeof stockUpdateSchema>;

/* ------------------------------------------------------------------ */
/* Requests                                                            */
/* ------------------------------------------------------------------ */

export const requestSchema = z.object({
  sparePartId: z.string().min(1, "Choose the part you need."),
  quantity: z.number().int("Use a whole number.").min(1, "Quantity must be at least 1."),
  targetPrice: z.number().min(0, "Target price cannot be negative.").optional(),
  deliveryLocation: z.string().trim().min(8, "Enter the delivery address and gate details.").max(300),
  requiredDeliveryDate: z.string().optional(),
  additionalRequirements: z.string().trim().max(1000).optional(),
});
export type RequestFormValues = z.input<typeof requestSchema>;

export const quoteSchema = z.object({
  quotedPrice: z.number().positive("Enter a quoted unit price greater than zero."),
  note: z.string().trim().max(500).optional(),
});
export type QuoteFormValues = z.input<typeof quoteSchema>;

export const rejectSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .min(10, "Give a specific reason — the factory relies on it to source elsewhere.")
    .max(500, "Keep the reason under 500 characters."),
});
export type RejectFormValues = z.infer<typeof rejectSchema>;

export const statusNoteSchema = z.object({
  note: z.string().trim().max(500).optional(),
});

/* ------------------------------------------------------------------ */
/* Query parsing helpers                                               */
/* ------------------------------------------------------------------ */

export const positiveIntString = z
  .string()
  .regex(/^\d+$/, "Enter a whole number.")
  .transform((value) => Number(value));

export const optionalPriceRangeSchema = z
  .object({
    minPrice: z.number().min(0).optional(),
    maxPrice: z.number().min(0).optional(),
  })
  .refine(
    (range) => range.minPrice === undefined || range.maxPrice === undefined || range.minPrice <= range.maxPrice,
    { path: ["maxPrice"], message: "Maximum price must be greater than or equal to minimum price." },
  );
