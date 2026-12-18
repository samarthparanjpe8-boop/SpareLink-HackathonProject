import type { Metadata } from "next";

import { FactoryProfilePage } from "@/components/factory/FactoryProfilePage";

export const metadata: Metadata = {
  title: "Company Profile",
};

export default function FactoryProfileRoutePage() {
  return <FactoryProfilePage />;
}
