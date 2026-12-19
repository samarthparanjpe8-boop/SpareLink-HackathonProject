"use client";
import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { useToast } from "@/components/common/Toast";
import { PartForm } from "@/components/supplier/PartForm";
import { SupplierPageHeader } from "@/components/supplier/SupplierPageHeader";
import { SUPPLIER_ROUTES } from "@/constants/routes";
import { partService } from "@/services/part.service";
function EditProductContent() {
    const params = useParams();
    const id = Array.isArray(params.id) ? params.id[0] : params.id;
    const router = useRouter();
    const { toast } = useToast();
    const [part, setPart] = React.useState(null);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);
    React.useEffect(() => {
        if (!id)
            return;
        partService
            .getPart(id)
            .then(setPart)
            .catch((err) => setError(err instanceof Error ? err.message : "Could not load listing."))
            .finally(() => setLoading(false));
    }, [id]);
    return (<div className="space-y-5">
      <SupplierPageHeader title="Edit Listing" description="Update pricing, stock, compatible industries or technical specifications."/>
      {loading ? (<Skeleton className="h-96 w-full"/>) : error || !part ? (<EmptyState title="Listing not found" description={error ?? "Unable to load this spare part."} action={<Button asChild variant="secondary" size="sm"><Link href={SUPPLIER_ROUTES.inventory}>Back to inventory</Link></Button>}/>) : (<PartForm initial={part} submitLabel="Save changes" onCancel={() => router.push(SUPPLIER_ROUTES.inventory)} onSubmit={async (payload) => {
                await partService.updatePart(part._id, payload);
                toast({ tone: "success", title: "Listing updated", description: payload.name });
                router.push(SUPPLIER_ROUTES.inventory);
            }}/>)}
    </div>);
}
export default function EditProductPage() {
    return (<React.Suspense fallback={<Skeleton className="h-96 w-full"/>}>
      <EditProductContent />
    </React.Suspense>);
}
