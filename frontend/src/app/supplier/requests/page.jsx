"use client";
import * as React from "react";
import { RequestStatusBadge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { FormField } from "@/components/common/FormField";
import { Modal } from "@/components/common/Modal";
import { Pagination } from "@/components/common/Pagination";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { useToast } from "@/components/common/Toast";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { FilterSelect } from "@/components/public/FilterControls";
import { SupplierPageHeader } from "@/components/supplier/SupplierPageHeader";
import { formatDate, formatMoney } from "@/lib/formatters";
import { requestService } from "@/services/request.service";
export default function SupplierRequestsPage() {
    const { toast } = useToast();
    const [statusFilter, setStatusFilter] = React.useState("");
    const [page, setPage] = React.useState(1);
    const [requests, setRequests] = React.useState([]);
    const [pagination, setPagination] = React.useState({
        page: 1,
        limit: 15,
        total: 0,
        totalPages: 1,
    });
    const [loading, setLoading] = React.useState(true);
    const [quoteTarget, setQuoteTarget] = React.useState(null);
    const [quotePrice, setQuotePrice] = React.useState("");
    const [quoteNote, setQuoteNote] = React.useState("");
    const [rejectTarget, setRejectTarget] = React.useState(null);
    const [rejectReason, setRejectReason] = React.useState("");
    const [busyId, setBusyId] = React.useState(null);
    const load = React.useCallback(async () => {
        setLoading(true);
        try {
            const res = await requestService.listIncomingRequests({
                status: statusFilter || undefined,
                page,
                limit: 15,
            });
            setRequests(res.data);
            setPagination(res.pagination);
        }
        catch (err) {
            toast({
                tone: "error",
                title: "Failed to load incoming requests",
                description: err instanceof Error ? err.message : "",
            });
        }
        finally {
            setLoading(false);
        }
    }, [statusFilter, page, toast]);
    React.useEffect(() => {
        const controller = new AbortController();
        requestService
            .listIncomingRequests({ status: statusFilter || undefined, page, limit: 15 }, { signal: controller.signal })
            .then((res) => {
            if (controller.signal.aborted)
                return;
            setRequests(res.data);
            setPagination(res.pagination);
        })
            .catch((err) => {
            if (controller.signal.aborted)
                return;
            toast({
                tone: "error",
                title: "Failed to load incoming requests",
                description: err instanceof Error ? err.message : "",
            });
        })
            .finally(() => {
            if (!controller.signal.aborted)
                setLoading(false);
        });
        return () => controller.abort();
    }, [statusFilter, page, toast]);
    const handleAccept = async (req) => {
        setBusyId(req._id);
        try {
            await requestService.acceptRequest(req._id);
            toast({
                tone: "success",
                title: "Request accepted",
                description: `Confirmed transaction recorded for ${req.requestId}.`,
            });
            await load();
        }
        catch (err) {
            toast({ tone: "error", title: "Accept failed", description: err instanceof Error ? err.message : "" });
        }
        finally {
            setBusyId(null);
        }
    };
    const handleQuoteSubmit = async () => {
        if (!quoteTarget)
            return;
        const price = Number(quotePrice);
        if (!Number.isFinite(price) || price <= 0) {
            toast({ tone: "warning", title: "Enter a valid quoted price" });
            return;
        }
        setBusyId(quoteTarget._id);
        try {
            await requestService.updateRequestStatus(quoteTarget._id, {
                status: "quoted",
                quotedPrice: price,
                note: quoteNote.trim() || undefined,
            });
            toast({ tone: "success", title: "Quotation submitted", description: quoteTarget.requestId });
            setQuoteTarget(null);
            setQuotePrice("");
            setQuoteNote("");
            await load();
        }
        catch (err) {
            toast({ tone: "error", title: "Quote failed", description: err instanceof Error ? err.message : "" });
        }
        finally {
            setBusyId(null);
        }
    };
    const handleRejectSubmit = async () => {
        if (!rejectTarget || rejectReason.trim().length < 5) {
            toast({ tone: "warning", title: "Provide a rejection reason (at least 5 characters)" });
            return;
        }
        setBusyId(rejectTarget._id);
        try {
            await requestService.rejectRequest(rejectTarget._id, { rejectionReason: rejectReason.trim() });
            toast({ tone: "info", title: "Request rejected", description: rejectTarget.requestId });
            setRejectTarget(null);
            setRejectReason("");
            await load();
        }
        catch (err) {
            toast({ tone: "error", title: "Reject failed", description: err instanceof Error ? err.message : "" });
        }
        finally {
            setBusyId(null);
        }
    };
    const handleAdvanceStatus = async (req, nextStatus) => {
        setBusyId(req._id);
        try {
            await requestService.updateRequestStatus(req._id, { status: nextStatus });
            toast({ tone: "success", title: `Marked as ${nextStatus}`, description: req.requestId });
            await load();
        }
        catch (err) {
            toast({ tone: "error", title: "Status update failed", description: err instanceof Error ? err.message : "" });
        }
        finally {
            setBusyId(null);
        }
    };
    return (<div className="space-y-5">
      <SupplierPageHeader title="Incoming Requests" description="Respond to procurement inquiries: submit quotations, accept to create a confirmed transaction, reject, or progress fulfilment." actions={<div className="w-48">
            <FilterSelect aria-label="Filter by status" value={statusFilter} onChange={(val) => {
                setStatusFilter(val);
                setPage(1);
            }} options={[
                { value: "", label: "All statuses" },
                { value: "pending", label: "Pending" },
                { value: "quoted", label: "Quoted" },
                { value: "accepted", label: "Accepted" },
                { value: "processing", label: "Processing" },
                { value: "completed", label: "Completed" },
                { value: "rejected", label: "Rejected" },
                { value: "cancelled", label: "Cancelled" },
            ]}/>
          </div>}/>

      {loading ? (<div className="space-y-3">
          {[0, 1, 2].map((i) => (<Skeleton key={i} className="h-28 w-full"/>))}
        </div>) : requests.length === 0 ? (<EmptyState title="No incoming requests" description="Requests submitted by factories for your listed spare parts will appear here."/>) : (<div className="space-y-3">
          {requests.map((req) => {
                const busy = busyId === req._id;
                return (<article key={req._id} className="rounded-md border border-line bg-paper-raised p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="part-number text-xs font-semibold text-petrol-800">{req.requestId}</span>
                      <RequestStatusBadge status={req.status}/>
                    </div>
                    <h2 className="mt-1.5 font-display text-xl font-bold text-ink">
                      {req.sparePartId?.name ?? "Spare part"}
                    </h2>
                    <p className="text-xs text-ink-muted">
                      Factory: <strong className="text-ink-secondary">{req.factoryId?.companyName ?? "Factory"}</strong> ·{" "}
                      {req.industryId?.name ?? "Industry"} · Requested {formatDate(req.createdAt)}
                    </p>
                  </div>

                  <dl className="grid grid-cols-3 gap-4 text-xs">
                    <div>
                      <dt className="spec-label">Quantity</dt>
                      <dd className="mt-0.5 font-mono font-semibold text-ink">{req.quantity}</dd>
                    </div>
                    <div>
                      <dt className="spec-label">Target</dt>
                      <dd className="mt-0.5 font-mono text-ink-secondary">
                        {typeof req.targetPrice === "number" ? formatMoney(req.targetPrice) : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="spec-label">Quoted</dt>
                      <dd className="mt-0.5 font-mono font-semibold text-petrol-800">
                        {typeof req.quotedPrice === "number" ? formatMoney(req.quotedPrice) : "—"}
                      </dd>
                    </div>
                  </dl>
                </div>

                {req.deliveryLocation ? (<p className="mt-2.5 text-xs text-ink-secondary">
                    <span className="spec-label mr-1.5">Delivery</span>
                    {req.deliveryLocation}
                    {req.requiredDeliveryDate ? ` · Due ${formatDate(req.requiredDeliveryDate)}` : ""}
                  </p>) : null}
                {req.rejectionReason ? (<p className="mt-2 text-xs text-danger">Rejection reason: {req.rejectionReason}</p>) : null}

                <div className="mt-4 flex flex-wrap gap-2 border-t border-line-soft pt-3">
                  {req.status === "pending" || req.status === "quoted" ? (<>
                      <Button size="sm" variant="primary" loading={busy} onClick={() => void handleAccept(req)}>
                        Accept &amp; confirm
                      </Button>
                      <Button size="sm" variant="secondary" disabled={busy} onClick={() => {
                            setQuoteTarget(req);
                            setQuotePrice(req.quotedPrice ? String(req.quotedPrice) : req.targetPrice ? String(req.targetPrice) : "");
                        }}>
                        {req.status === "quoted" ? "Revise quotation" : "Submit quotation"}
                      </Button>
                      <Button size="sm" variant="ghost" disabled={busy} onClick={() => setRejectTarget(req)}>
                        Reject
                      </Button>
                    </>) : null}
                  {req.status === "accepted" ? (<Button size="sm" variant="primary" loading={busy} onClick={() => void handleAdvanceStatus(req, "processing")}>
                      Mark processing
                    </Button>) : null}
                  {req.status === "processing" ? (<Button size="sm" variant="primary" loading={busy} onClick={() => void handleAdvanceStatus(req, "completed")}>
                      Mark completed
                    </Button>) : null}
                </div>
              </article>);
            })}

          {pagination.totalPages > 1 ? (<div className="flex justify-center pt-2">
              <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage}/>
            </div>) : null}
        </div>)}

      <Modal open={Boolean(quoteTarget)} onOpenChange={(open) => {
            if (!open)
                setQuoteTarget(null);
        }} title={`Submit quotation — ${quoteTarget?.requestId ?? ""}`} description="Enter your unit price offer for this procurement request." footer={<div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setQuoteTarget(null)}>Cancel</Button>
            <Button variant="primary" size="sm" loading={Boolean(busyId)} onClick={() => void handleQuoteSubmit()}>Send quote</Button>
          </div>}>
        <div className="space-y-3">
          <FormField name="quotedPrice" label="Unit price (INR)" required>
            {({ invalid, ...field }) => (<input {...field} type="number" min={1} step="0.01" value={quotePrice} onChange={(e) => setQuotePrice(e.target.value)} className={fieldControlClass({ invalid })}/>)}
          </FormField>
          <FormField name="quoteNote" label="Note (optional)">
            {({ invalid, ...field }) => (<textarea {...field} rows={2} value={quoteNote} onChange={(e) => setQuoteNote(e.target.value)} placeholder="Lead time, GST notes, packaging…" className={fieldControlClass({ invalid })}/>)}
          </FormField>
        </div>
      </Modal>

      <Modal open={Boolean(rejectTarget)} onOpenChange={(open) => {
            if (!open)
                setRejectTarget(null);
        }} title={`Reject request — ${rejectTarget?.requestId ?? ""}`} description="Provide a brief reason so the factory can source elsewhere." footer={<div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button variant="danger" size="sm" loading={Boolean(busyId)} onClick={() => void handleRejectSubmit()}>Reject request</Button>
          </div>}>
        <FormField name="rejectionReason" label="Rejection reason" required>
          {({ invalid, ...field }) => (<textarea {...field} rows={3} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Out of stock, incompatible spec, unable to meet delivery date…" className={fieldControlClass({ invalid })}/>)}
        </FormField>
      </Modal>
    </div>);
}
