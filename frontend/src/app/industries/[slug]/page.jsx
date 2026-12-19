import * as React from "react";
import { Footer } from "@/components/layout/Footer";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicPageFallback } from "@/components/public/PublicPageFallback";
import { IndustryDetailView } from "./IndustryDetailView";
export default function IndustryDetailPage() {
    return (<>
      <React.Suspense fallback={<header className="h-16 border-b border-line bg-paper"/>}>
        <PublicNavbar />
      </React.Suspense>
      <React.Suspense fallback={<PublicPageFallback cards={6}/>}>
        <IndustryDetailView />
      </React.Suspense>
      <Footer />
    </>);
}
