import type { Metadata } from "next";

import { FactoryIndustriesPage } from "@/components/factory/FactoryIndustriesPage";

export const metadata: Metadata = {
  title: "Industries",
};

export default function FactoryIndustriesRoutePage() {
  return <FactoryIndustriesPage />;
}
