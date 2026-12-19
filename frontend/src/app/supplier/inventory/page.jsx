"use client";
import * as React from "react";
import Link from "next/link";
import { Edit, PackagePlus, Trash2 } from "lucide-react";
import { AvailabilityBadge, ConditionBadge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { useToast } from "@/components/common/Toast";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { SupplierPageHeader } from "@/components/supplier/SupplierPageHeader";
import { SUPPLIER_ROUTES } from "@/constants/routes";
import { formatMoney, formatNumber } from "@/lib/formatters";
import { useAuth } from "@/providers/AuthProvider";
import { partService } from "@/services/part.service";
export default function SupplierInventoryPage() {
    const { supplierProfile } = useAuth();
    const { toast } = useToast();
    const [parts, setParts] = React.useState([]);
    const [pagination, setPagination] = React.useState({
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 1,
    });
    const [search, setSearch] = React.useState("");
    const [page, setPage] = React.useState(1);
    const [loading, setLoading] = React.useState(true);
    const [deleteTarget, setDeleteTarget] = React.useState(null);
    const [stockDraft, setStockDraft] = React.useState({});
    const supplierId = supplierProfile?._id;
    const load = React.useCallback(async () => {
        if (!supplierId)
            return;
        setLoading(true);
        try {
            const res = await partService.listSupplierParts(supplierId, {
                q: search.trim() || undefined,
                page,
                limit: 20,
                includeInactive: true,
            });
            setParts(res.data);
            setPagination(res.pagination);
        }
        catch (err) {
            toast({
                tone: "error",
                title: "Failed to load inventory",
                description: err instanceof Error ? err.message : "Try again.",
            });
        }
        finally {
            setLoading(false);
        }
    }, [supplierId, search, page, toast]);
    React.useEffect(() => {
        if (!supplierId)
            return;
        const controller = new AbortController();
        partService
            .listSupplierParts(supplierId, { q: search.trim() || undefined, page, limit: 20, includeInactive: true }, { signal: controller.signal })
            .then((res) => {
            if (controller.signal.aborted)
                return;
            setParts(res.data);
            setPagination(res.pagination);
        })
            .catch((err) => {
            if (controller.signal.aborted)
                return;
            toast({
                tone: "error",
                title: "Failed to load inventory",
                description: err instanceof Error ? err.message : "Try again.",
            });
        })
            .finally(() => {
            if (!controller.signal.aborted)
                setLoading(false);
        });
        return () => controller.abort();
    }, [supplierId, search, page, toast]);
    const handleStockSave = async (part) => {
        const raw = stockDraft[part._id];
        const qty = Number(raw);
        if (!Number.isInteger(qty) || qty < 0) {
            toast({ tone: "warning", title: "Invalid quantity", description: "Enter a non-negative whole number." });
            return;
        }
        try {
            await partService.updateStock(part._id, { availableQuantity: qty });
            toast({ tone: "success", title: "Stock updated", description: `${part.name} set to ${qty} units.` });
            setStockDraft((prev) => {
                const next = { ...prev };
                delete next[part._id];
                return next;
            });
            await load();
        }
        catch (err) {
            toast({ tone: "error", title: "Stock update failed", description: err instanceof Error ? err.message : "" });
        }
    };
    const handleDelete = async () => {
        if (!deleteTarget)
            return;
        try {
            await partService.deletePart(deleteTarget._id);
            toast({ tone: "success", title: "Listing removed", description: deleteTarget.name });
            setDeleteTarget(null);
            await load();
        }
        catch (err) {
            toast({ tone: "error", title: "Delete failed", description: err instanceof Error ? err.message : "" });
        }
    };
    return (<div className="space-y-5">
      <SupplierPageHeader title="Inventory" description="Manage spare-part listings, stock quantities, availability status, pricing and technical specifications." actions={<Button asChild variant="primary" size="sm">
            <Link href={SUPPLIER_ROUTES.addProduct}>
              <PackagePlus size={14} aria-hidden="true"/>
              Add product
            </Link>
          </Button>}/>

      <div className="flex flex-wrap items-center gap-3">
        <input type="search" value={search} onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
        }} placeholder="Search your part names or part numbers…" className={fieldControlClass({ className: "max-w-sm" })}/>
        <span className="spec-label">{pagination.total} listing(s)</span>
      </div>

      {loading ? (<div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (<Skeleton key={i} className="h-14 w-full"/>))}
        </div>) : parts.length === 0 ? (<EmptyState title="No listings yet" description="Add your first industrial spare part so factories in your industries can discover it." action={<Button asChild variant="primary" size="sm"><Link href={SUPPLIER_ROUTES.addProduct}>Add product</Link></Button>}/>) : (<>
          <div className="overflow-x-auto rounded-md border border-line bg-paper-raised">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <thead className="border-b border-line bg-paper text-2xs uppercase tracking-[0.06em] text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-mono">Part</th>
                  <th className="px-4 py-3 font-mono">Category</th>
                  <th className="px-4 py-3 font-mono">Price</th>
                  <th className="px-4 py-3 font-mono">Stock</th>
                  <th className="px-4 py-3 font-mono">Status</th>
                  <th className="px-4 py-3 text-right font-mono">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {parts.map((part) => (<tr key={part._id} className={part.isActive ? "" : "opacity-60"}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{part.name}</p>
                      <p className="part-number text-xs text-ink-muted">
                        {part.partNumber} · {part.manufacturer}
                      </p>
                      {part.condition !== "new" ? (<div className="mt-1">
                          <ConditionBadge condition={part.condition}/>
                        </div>) : null}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-secondary">{part.componentCategory}</td>
                    <td className="px-4 py-3 font-mono text-xs font-medium text-ink">
                      {formatMoney(part.price, part.currency)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <input type="number" min={0} value={stockDraft[part._id] ?? String(part.availableQuantity)} onChange={(e) => setStockDraft((prev) => ({ ...prev, [part._id]: e.target.value }))} aria-label={`Stock quantity for ${part.name}`} className="h-8 w-20 rounded-sm border border-line bg-paper-elevated px-2 font-mono text-xs"/>
                        {stockDraft[part._id] !== undefined ? (<Button size="sm" variant="primary" onClick={() => void handleStockSave(part)}>
                            Save
                          </Button>) : (<span className="text-2xs text-ink-faint">MOQ {formatNumber(part.minimumOrderQuantity)}</span>)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <AvailabilityBadge status={part.availabilityStatus}/>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <Button asChild size="sm" variant="secondary">
                          <Link href={SUPPLIER_ROUTES.editProduct(part._id)}>
                            <Edit size={13} aria-hidden="true"/>
                            Edit
                          </Link>
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(part)} aria-label={`Delete ${part.name}`}>
                          <Trash2 size={14} className="text-danger" aria-hidden="true"/>
                        </Button>
                      </div>
                    </td>
                  </tr>))}
              </tbody>
            </table>
          </div>
          {pagination.totalPages > 1 ? (<div className="flex justify-center pt-2">
              <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage}/>
            </div>) : null}
        </>)}

      <ConfirmDialog open={Boolean(deleteTarget)} onOpenChange={(open) => {
            if (!open)
                setDeleteTarget(null);
        }} title="Delete spare-part listing?" description={`"${deleteTarget?.name ?? ""}" will be removed from active search. Parts referenced by historical requests/transactions are soft-deleted to preserve audit integrity.`} confirmLabel="Delete listing" tone="danger" onConfirm={handleDelete}/>
    </div>);
}
