"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, MapPin } from "lucide-react";
import { Badge, SupplierTypeBadge, VerificationBadge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { PartCard } from "@/components/parts/PartCard";
import { Breadcrumbs, PageIntro } from "@/components/public/PageIntro";
import { SupplierLocationMap, SupplierMapUnavailable } from "@/components/suppliers/SupplierLocationMap";
import { AUTH_ROUTES, PUBLIC_ROUTES } from "@/constants/routes";
import { latLngFromGeoPoint } from "@/lib/geo";
import { supplierService } from "@/services/supplier.service";
export function SupplierProfileView() {
    const params = useParams();
    const id = Array.isArray(params.id) ? params.id[0] : params.id;
    const [detail, setDetail] = React.useState(null);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);
    React.useEffect(() => {
        if (!id)
            return;
        const controller = new AbortController();
        supplierService
            .getSupplier(id, { limit: 12 }, { signal: controller.signal })
            .then((res) => {
            if (controller.signal.aborted)
                return;
            setError(null);
            setDetail(res);
        })
            .catch((err) => {
            if (controller.signal.aborted)
                return;
            setError(err instanceof Error ? err.message : "Failed to load supplier profile.");
        })
            .finally(() => {
            if (!controller.signal.aborted)
                setLoading(false);
        });
        return () => controller.abort();
    }, [id]);
    const supplier = detail?.supplier ?? null;
    const coords = supplier ? latLngFromGeoPoint(supplier.location) : null;
    return (<main id="main-content" className="min-h-[65dvh] bg-paper">
        {loading ? (<div className="mx-auto max-w-shell px-4 py-12 sm:px-6 lg:px-8">
            <Skeleton className="h-9 w-80"/>
            <Skeleton className="mt-4 h-4 w-full max-w-lg"/>
            <Skeleton className="mt-8 h-56 w-full"/>
          </div>) : error || !supplier ? (<div className="mx-auto max-w-shell px-4 py-16 sm:px-6 lg:px-8">
            <EmptyState title="Supplier not found" description={error ?? "This supplier profile is unavailable."} action={<Button asChild variant="secondary" size="sm"><Link href={PUBLIC_ROUTES.suppliers}>Back to suppliers</Link></Button>}/>
          </div>) : (<>
            <PageIntro above={<Breadcrumbs items={[
                    { label: "Home", href: PUBLIC_ROUTES.home },
                    { label: "Suppliers", href: PUBLIC_ROUTES.suppliers },
                    { label: supplier.businessName },
                ]}/>} title={supplier.businessName} description={<div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <SupplierTypeBadge type={supplier.supplierType}/>
                    <VerificationBadge status={supplier.verificationStatus}/>
                  </div>
                  <p className="flex items-center gap-1.5 text-sm text-ink-secondary">
                    <MapPin size={15} aria-hidden="true" className="shrink-0 text-ink-faint"/>
                    {[supplier.address, supplier.city, supplier.state, supplier.pinCode]
                    .filter(Boolean)
                    .join(", ")}
                  </p>
                  {supplier.description ? (<p className="text-sm leading-relaxed text-ink-secondary">{supplier.description}</p>) : null}
                </div>} actions={<Button asChild variant="primary" size="md">
                  <Link href={`${AUTH_ROUTES.login}?from=${encodeURIComponent(`/factory/suppliers`)}`}>
                    Sign in to request parts
                    <ArrowRight size={14} aria-hidden="true"/>
                  </Link>
                </Button>}/>

            <div className="mx-auto max-w-shell space-y-10 px-4 py-10 sm:px-6 lg:px-8">
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-5 lg:col-span-7">
                  <div className="rounded-md border border-line bg-paper-raised p-5">
                    <h2 className="spec-label text-petrol-700">Specialisations &amp; coverage</h2>
                    <dl className="mt-4 space-y-4 text-sm">
                      <div>
                        <dt className="spec-label">Industries served</dt>
                        <dd className="mt-1.5 flex flex-wrap gap-1.5">
                          {(supplier.industriesServed ?? []).map((ind) => (<Link key={ind._id} href={PUBLIC_ROUTES.industryDetail(ind.slug)}>
                              <Badge tone="primary" size="sm" mono={false}>
                                {ind.name}
                              </Badge>
                            </Link>))}
                        </dd>
                      </div>
                      <div>
                        <dt className="spec-label">Product categories</dt>
                        <dd className="mt-1.5 flex flex-wrap gap-1.5">
                          {(supplier.componentCategories ?? []).map((cat) => (<Badge key={cat} tone="neutral" size="sm" mono={false}>
                              {cat}
                            </Badge>))}
                        </dd>
                      </div>
                      {(supplier.brandsSupported ?? []).length > 0 ? (<div>
                          <dt className="spec-label">Brands supported</dt>
                          <dd className="mt-1.5 flex flex-wrap gap-1.5">
                            {supplier.brandsSupported.map((brand) => (<span key={brand} className="rounded-xs border border-line bg-paper px-2 py-0.5 font-mono text-2xs text-ink-secondary">
                                {brand}
                              </span>))}
                          </dd>
                        </div>) : null}
                      {(supplier.machinerySupported ?? []).length > 0 ? (<div>
                          <dt className="spec-label">Machinery supported</dt>
                          <dd className="mt-1.5 flex flex-wrap gap-1.5">
                            {supplier.machinerySupported.map((m) => (<span key={m} className="rounded-xs border border-line-soft bg-paper px-2 py-0.5 text-2xs text-ink-secondary">
                                {m}
                              </span>))}
                          </dd>
                        </div>) : null}
                      {(supplier.servicesOffered ?? []).length > 0 ? (<div>
                          <dt className="spec-label">Services offered</dt>
                          <dd className="mt-1.5 flex flex-wrap gap-1.5">
                            {supplier.servicesOffered.map((svc) => (<Badge key={svc} tone="outline" size="sm" mono={false}>
                                {svc}
                              </Badge>))}
                          </dd>
                        </div>) : null}
                      {supplier.gstNumber ? (<div>
                          <dt className="spec-label">GSTIN</dt>
                          <dd className="part-number mt-1 text-xs text-ink-secondary">{supplier.gstNumber}</dd>
                        </div>) : null}
                    </dl>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div className="rounded-md border border-line bg-paper-raised p-4">
                    <h2 className="spec-label mb-3 text-petrol-700">Verified location</h2>
                    {coords ? (<SupplierLocationMap lat={coords.lat} lng={coords.lng} name={supplier.businessName} addressLine={[supplier.address, supplier.city, supplier.state].filter(Boolean).join(", ")}/>) : (<SupplierMapUnavailable />)}
                    <p className="mt-3 text-xs text-ink-muted">
                      {[supplier.address, supplier.city, supplier.state, supplier.pinCode]
                .filter(Boolean)
                .join(", ")}
                    </p>
                  </div>
                </div>
              </div>

              <section>
                <div className="mb-5 border-b border-line pb-3">
                  <p className="spec-label">Active inventory</p>
                  <h2 className="font-display text-2xl font-bold text-ink">
                    Listings from {supplier.businessName} ({detail?.pagination.total ?? 0})
                  </h2>
                </div>
                {(detail?.listings ?? []).length === 0 ? (<EmptyState title="No active listings" description="This supplier has not published active spare parts yet."/>) : (<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {detail.listings.map((part) => (<PartCard key={part._id} part={part} supplierFallback={{
                        businessName: supplier.businessName,
                        supplierType: supplier.supplierType,
                        city: supplier.city,
                        state: supplier.state,
                    }}/>))}
                  </div>)}
              </section>
            </div>
          </>)}
    </main>);
}
