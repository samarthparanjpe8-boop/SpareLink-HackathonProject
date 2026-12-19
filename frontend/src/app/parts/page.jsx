import { Footer } from "@/components/layout/Footer";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PartsView } from "./PartsView";
export default function PublicPartsPage() {
    return (<>
      <PublicNavbar />
      <PartsView />
      <Footer />
    </>);
}
