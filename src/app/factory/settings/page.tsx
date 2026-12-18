import type { Metadata } from "next";

import { FactorySettingsPage } from "@/components/factory/FactorySettingsPage";

export const metadata: Metadata = {
  title: "Settings",
};

export default function FactorySettingsRoutePage() {
  return <FactorySettingsPage />;
}
