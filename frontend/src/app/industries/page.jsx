import { Footer } from "@/components/layout/Footer";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { IndustriesView } from "./IndustriesView";
export default function IndustriesPage() {
    return (<>
      <PublicNavbar />
      <IndustriesView />
      <Footer />
    </>);
}
