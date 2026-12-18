import type { Metadata } from "next";

import { FactoryOverviewView } from "@/components/factory/FactoryOverviewView";

export const metadata: Metadata = {
  title: "Factory overview",
};

export default function FactoryOverviewPage() {
  return <FactoryOverviewView />;
}
