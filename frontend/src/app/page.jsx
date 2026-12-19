import { AssistantSection } from "@/components/landing/AssistantSection";
import { BenefitsSection } from "@/components/landing/BenefitsSection";
import { HeroSection } from "@/components/landing/HeroSection";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { IndustryPreviewSection } from "@/components/landing/IndustryPreviewSection";
import { IntelligenceSection } from "@/components/landing/IntelligenceSection";
import { PlatformStatsSection } from "@/components/landing/PlatformStatsSection";
import { SupplierNetworkSection } from "@/components/landing/SupplierNetworkSection";
import { VerticalsShowcaseSection } from "@/components/landing/VerticalsShowcaseSection";
import { Footer } from "@/components/layout/Footer";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
export default function Home() {
    return (<>
      <PublicNavbar />
      <main id="main-content">
        <HeroSection />
        <IndustryPreviewSection />
        <HowItWorksSection />
        <VerticalsShowcaseSection />
        <SupplierNetworkSection />
        <IntelligenceSection />
        <AssistantSection />
        <BenefitsSection />
        <PlatformStatsSection />
      </main>
      <Footer />
    </>);
}
