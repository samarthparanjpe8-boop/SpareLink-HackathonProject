import * as React from "react";
import { Footer } from "@/components/layout/Footer";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicPageFallback } from "@/components/public/PublicPageFallback";
import { PartDetailView } from "./PartDetailView";
export default function PartDetailPage() {
    return (<>
      <React.Suspense fallback={<header className="h-16 border-b border-line bg-paper"/>}>
        <PublicNavbar />
      </React.Suspense>
      <React.Suspense fallback={<PublicPageFallback cards={3}/>}>
        <PartDetailView />
      </React.Suspense>
      <Footer />
    </>);
}
