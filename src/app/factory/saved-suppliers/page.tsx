import type { Metadata } from "next";

import { SavedSuppliersPage } from "@/components/factory/SavedSuppliersPage";

export const metadata: Metadata = {
  title: "Saved Suppliers",
};

export default function FactorySavedSuppliersRoutePage() {
  return <SavedSuppliersPage />;
}
