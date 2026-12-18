import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Supplier overview",
};

export default function SupplierOverviewPage() {
  return (
    <div>
      <header className="border-b border-line pb-5">
        <p className="spec-label text-petrol-700">Supplier workspace</p>
        <h1 className="mt-1 font-display text-display-sm font-bold leading-none text-ink">Overview</h1>
        <p className="mt-2.5 max-w-prose text-sm leading-relaxed text-ink-muted">
          This route is guarded for supplier accounts and rendered inside the shared dashboard shell.
          Listing KPIs, low-stock counts, incoming requests and industry demand breakdowns arrive with
          the overview modules.
        </p>
      </header>
      <div className="mt-6 rounded-md border border-dashed border-line-strong bg-paper-raised px-5 py-6">
        <p className="spec-label">Workspace ready</p>
        <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-ink-secondary">
          Use the topbar to switch your active industry, check notifications from the bell, or open
          the account menu. Every sidebar section is wired to its route.
        </p>
      </div>
    </div>
  );
}
