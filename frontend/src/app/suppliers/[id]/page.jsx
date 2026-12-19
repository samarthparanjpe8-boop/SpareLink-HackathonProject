import * as React from "react";
import { Footer } from "@/components/layout/Footer";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicPageFallback } from "@/components/public/PublicPageFallback";
import { SupplierProfileView } from "./SupplierProfileView";
export default function SupplierProfilePage() {
    return (<>
      <React.Suspense fallback={<header className="h-16 border-b border-line bg-paper"/>}>
        <PublicNavbar />
      </React.Suspense>
      <React.Suspense fallback={<PublicPageFallback cards={6}/>}>
        <SupplierProfileView />
      </React.Suspense>
      <Footer />
    </>);
}
