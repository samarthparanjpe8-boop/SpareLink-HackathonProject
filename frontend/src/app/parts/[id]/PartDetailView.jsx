"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Building2, MapPin, ShieldCheck, Wallet } from "lucide-react";
import { AvailabilityBadge, Badge, ConditionBadge, SupplierTypeBadge, VerificationBadge, } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { PartIllustration } from "@/components/parts/PartIllustration";
import { SpareBucksCheckoutModal } from "@/components/sparebucks/SpareBucksCheckoutModal";
import { Breadcrumbs, PageIntro } from "@/components/public/PageIntro";
import { AUTH_ROUTES, FACTORY_ROUTES, PUBLIC_ROUTES } from "@/constants/routes";
import { formatMoney, formatNumber } from "@/lib/formatters";
import { partIndustries, partSupplier } from "@/lib/partShape";
import { useAuth } from "@/providers/AuthProvider";
import { partService } from "@/services/part.service";
export function PartDetailView() {
    const params = useParams();
    const id = Array.isArray(params.id) ? params.id[0] : params.id;
    const { role, isAuthenticated } = useAuth();
    const [part, setPart] = React.useState(null);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);
    const [sbOpen, setSbOpen] = React.useState(false);
    React.useEffect(() => {
        if (!id)
            return;
        const controller = new AbortController();
        partService
            .getPart(id, { signal: controller.signal })
            .then((res) => {
            if (controller.signal.aborted)
                return;
            setError(null);
            setPart(res);
        })
            .catch((err) => {
            if (controller.signal.aborted)
                return;
            setError(err instanceof Error ? err.message : "Failed to load spare part.");
        })
            .finally(() => {
            if (!controller.signal.aborted)
                setLoading(false);
        });
        return () => controller.abort();
    }, [id]);
    const supplier = part ? partSupplier(part) : null;
    const industries = part ? partIndustries(part) : [];
    const specs = part?.specifications ? Object.entries(part.specifications) : [];
    const requestHref = isAuthenticated && role === "factory"
        ? `${FACTORY_ROUTES.parts}?q=${encodeURIComponent(part?.partNumber ?? "")}`
        : `${AUTH_ROUTES.login}?from=${encodeURIComponent(`${FACTORY_ROUTES.parts}?q=${part?.partNumber ?? ""}`)}`;
    return (<main id="main-content" className="min-h-[65dvh] bg-paper">
        {loading ? (<div className="mx-auto max-w-shell px-4 py-12 sm:px-6 lg:px-8">
            <Skeleton className="h-8 w-80"/>
            <Skeleton className="mt-6 h-80 w-full"/>
          </div>) : error || !part ? (<div className="mx-auto max-w-shell px-4 py-16 sm:px-6 lg:px-8">
            <EmptyState title="Spare part not found" description={error ?? "This listing may have been removed or deactivated."} action={<Button asChild variant="secondary" size="sm"><Link href={PUBLIC_ROUTES.parts}>Browse catalogue</Link></Button>}/>
          </div>) : (<>
            <PageIntro above={<Breadcrumbs items={[
                    { label: "Home", href: PUBLIC_ROUTES.home },
                    { label: "Spare Parts", href: PUBLIC_ROUTES.parts },
                    { label: part.name },
                ]}/>} title={part.name} description={<div className="flex flex-wrap items-center gap-2">
                  <span className="part-number text-sm font-medium text-ink-secondary">{part.partNumber}</span>
                  <span className="text-ink-faint">·</span>
                  <span className="text-sm text-ink-muted">{part.manufacturer}</span>
                  <AvailabilityBadge status={part.availabilityStatus}/>
                  {part.condition !== "new" || supplier?.supplierType === "refurbished_used" ? (<ConditionBadge condition={part.condition} supplierType={supplier?.supplierType}/>) : null}
                </div>} actions={<div className="flex flex-wrap items-center gap-2">
                  {isAuthenticated && (role === "factory" || role === "supplier") && part.availabilityStatus !== "out_of_stock" ? (<Button variant="secondary" size="md" leftIcon={<Wallet size={14} aria-hidden="true"/>} onClick={() => setSbOpen(true)}>
                      Pay with SpareBucks
                    </Button>) : null}
                  {role !== "supplier" ? (<Button asChild variant="primary" size="md">
                    <Link href={requestHref}>
                      {isAuthenticated && role === "factory" ? "Request from supplier" : "Sign in to request"}
                      <ArrowRight size={14} aria-hidden="true"/>
                    </Link>
                  </Button>) : null}
                </div>}/>

            <div className="mx-auto grid max-w-shell gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-8">
              <div className="space-y-6 lg:col-span-7">
                <div className="overflow-hidden rounded-md border border-line bg-paper-raised">
                  <PartIllustration category={part.componentCategory} label={`${part.name} technical drawing`} className="h-64 w-full border-0"/>
                </div>

                <div className="rounded-md border border-line bg-paper-raised p-5">
                  <h2 className="spec-label text-petrol-700">Description</h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">{part.description}</p>
                </div>

                <div className="rounded-md border border-line bg-paper-raised p-5">
                  <h2 className="spec-label text-petrol-700">Technical specifications</h2>
                  {specs.length === 0 ? (<p className="mt-2.5 text-sm text-ink-muted">No additional specifications provided.</p>) : (<dl className="mt-3 divide-y divide-line-soft">
                      {specs.map(([key, value]) => (<div key={key} className="grid grid-cols-2 gap-4 py-2.5 text-sm">
                          <dt className="text-ink-muted">{key}</dt>
                          <dd className="font-mono text-xs font-medium text-ink">{String(value)}</dd>
                        </div>))}
                    </dl>)}
                </div>
              </div>

              <div className="space-y-6 lg:col-span-5">
                <div className="rounded-md border border-line-strong bg-paper-elevated p-5 shadow-card">
                  <p className="spec-label">Unit pricing &amp; stock</p>
                  <p className="mt-2 flex items-baseline gap-2">
                    <span className="font-display text-3xl font-bold text-ink">
                      {formatMoney(part.price, part.currency)}
                    </span>
                    <span className="text-sm text-ink-muted">/ unit</span>
                  </p>
                  <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line-soft pt-4 text-xs">
                    <div>
                      <dt className="spec-label">Available qty</dt>
                      <dd className="mt-1 font-mono text-sm font-semibold text-ink">
                        {formatNumber(part.availableQuantity)}
                      </dd>
                    </div>
                    <div>
                      <dt className="spec-label">Minimum order</dt>
                      <dd className="mt-1 font-mono text-sm font-semibold text-ink">
                        {formatNumber(part.minimumOrderQuantity)}
                      </dd>
                    </div>
                    <div>
                      <dt className="spec-label">Condition</dt>
                      <dd className="mt-1 capitalize text-ink-secondary">{part.condition}</dd>
                    </div>
                    <div>
                      <dt className="spec-label">Category</dt>
                      <dd className="mt-1 text-ink-secondary">{part.componentCategory}</dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-md border border-line bg-paper-raised p-5">
                  <h2 className="spec-label text-petrol-700">Compatible industries &amp; machinery</h2>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {industries.map((ind) => (<Link key={ind._id} href={PUBLIC_ROUTES.industryDetail(ind.slug)}>
                        <Badge tone="primary" size="sm" mono={false}>
                          {ind.name}
                        </Badge>
                      </Link>))}
                  </div>
                  {(part.machineryCategories ?? []).length > 0 ? (<div className="mt-3 flex flex-wrap gap-1.5 border-t border-line-soft pt-3">
                      {part.machineryCategories.map((m) => (<span key={m} className="rounded-xs border border-line bg-paper px-2 py-0.5 font-mono text-2xs text-ink-secondary">
                          {m}
                        </span>))}
                    </div>) : null}
                </div>

                {supplier ? (<div className="rounded-md border border-line bg-paper-raised p-5">
                    <div className="flex items-center gap-2 text-petrol-700">
                      <Building2 size={15} aria-hidden="true"/>
                      <h2 className="spec-label text-petrol-700">Listed supplier</h2>
                    </div>
                    <h3 className="mt-2 font-display text-xl font-bold text-ink">{supplier.businessName}</h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <SupplierTypeBadge type={supplier.supplierType} compact/>
                      <VerificationBadge status={supplier.verificationStatus}/>
                    </div>
                    <p className="mt-2.5 flex items-center gap-1.5 text-xs text-ink-muted">
                      <MapPin size={13} aria-hidden="true"/>
                      {[supplier.city, supplier.state].filter(Boolean).join(", ")}
                    </p>
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
                      <ShieldCheck size={13} aria-hidden="true" className="text-verified"/>
                      Verify compatibility specifications before ordering.
                    </p>
                    <div className="mt-4">
                      <Button asChild variant="secondary" size="sm" fullWidth>
                        <Link href={PUBLIC_ROUTES.supplierProfile(supplier._id)}>View supplier profile</Link>
                      </Button>
                    </div>
                  </div>) : null}
              </div>
            </div>
          </>)}
      <SpareBucksCheckoutModal part={part} open={sbOpen} onOpenChange={setSbOpen}/>
    </main>);
}
