import type { Metadata } from "next";

import { Showcase } from "./Showcase";

export const metadata: Metadata = {
  title: "UI kit bench",
  description: "Development-only showcase of the SpareLink common component kit.",
};

export default function DevUiPage() {
  return <Showcase />;
}
