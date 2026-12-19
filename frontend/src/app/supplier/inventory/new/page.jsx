"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/common/Toast";
import { PartForm } from "@/components/supplier/PartForm";
import { SupplierPageHeader } from "@/components/supplier/SupplierPageHeader";
import { SUPPLIER_ROUTES } from "@/constants/routes";
import { partService } from "@/services/part.service";
export default function AddProductPage() {
    const router = useRouter();
    const { toast } = useToast();
    return (<div className="space-y-5">
      <SupplierPageHeader title="Add Product" description="Publish a new spare-part listing tagged with compatible industries, machinery, brand and technical specifications."/>
      <PartForm submitLabel="Publish listing" onCancel={() => router.push(SUPPLIER_ROUTES.inventory)} onSubmit={async (payload) => {
            await partService.createPart(payload);
            toast({ tone: "success", title: "Listing published", description: payload.name });
            router.push(SUPPLIER_ROUTES.inventory);
        }}/>
    </div>);
}
