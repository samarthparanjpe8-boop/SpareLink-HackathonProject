import { Footer } from "@/components/layout/Footer";
import { PublicNavbar } from "@/components/layout/PublicNavbar";

export default function Home() {
  return (
    <>
      <PublicNavbar />
      <main
        id="main-content"
        className="mx-auto flex min-h-[62dvh] max-w-shell flex-col justify-center px-6 py-16"
      >
        <p className="spec-label">SpareLink · Application shell</p>
        <h1 className="mt-3 max-w-3xl text-display-lg text-ink">
          Find the Part. Reduce the Stoppage.
        </h1>
        <p className="mt-4 max-w-prose text-base text-ink-secondary">
          Public navigation, the shared dashboard shell, role-based sign-in and the industry
          context are in place. The landing page arrives in the next phase.
        </p>
      </main>
      <Footer />
    </>
  );
}
