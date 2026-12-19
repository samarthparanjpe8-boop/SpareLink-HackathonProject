import { Footer } from "@/components/layout/Footer";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { SuppliersView } from "./SuppliersView";
export default function SuppliersPage() {
    return (<>
      <PublicNavbar />
      <SuppliersView />
      <Footer />
    </>);
}
