"use client";
import * as React from "react";
import { Download } from "lucide-react";
import { TransactionStatusBadge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { FilterSelect } from "@/components/public/FilterControls";
import { SupplierPageHeader } from "@/components/supplier/SupplierPageHeader";
import { formatDate, formatMoney } from "@/lib/formatters";
import { transactionService } from "@/services/transaction.service";
function exportCsv(rows) {
    const headers = [
        "Transaction ID",
        "Date",
        "Factory",
        "Industry",
        "Part",
        "Part Number",
        "Quantity",
        "Unit Price",
        "Total Amount",
        "Status",
    ];
    const lines = rows.map((t) => [
        t.transactionId,
        formatDate(t.transactionDate),
        t.factoryId?.companyName ?? "",
        t.industryId?.name ?? "",
        t.sparePartId?.name ?? "",
        t.sparePartId?.partNumber ?? "",
        t.quantity,
        t.unitPrice,
        t.totalAmount,
        t.transactionStatus,
    ]);
    const csv = [headers, ...lines]
        .map((cols) => cols.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sparelink-supplier-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
}
export default function SupplierTransactionsPage() {
    const [status, setStatus] = React.useState("");
    const [page, setPage] = React.useState(1);
    const [transactions, setTransactions] = React.useState([]);
    const [pagination, setPagination] = React.useState({
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 1,
    });
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);
    React.useEffect(() => {
        const controller = new AbortController();
        transactionService
            .listTransactions({ status: status || undefined, page, limit: 20 }, { signal: controller.signal })
            .then((res) => {
            if (controller.signal.aborted)
                return;
            setError(null);
            setTransactions(res.data);
            setPagination(res.pagination);
        })
            .catch((err) => {
            if (controller.signal.aborted)
                return;
            setError(err instanceof Error ? err.message : "Failed to load transactions.");
        })
            .finally(() => {
            if (!controller.signal.aborted)
                setLoading(false);
        });
        return () => controller.abort();
    }, [status, page]);
    return (<div className="space-y-5">
      <SupplierPageHeader title="Transaction History" description="Confirmed sales ledger generated from accepted procurement requests. Only confirmed records feed SpareLink Intelligence forecasts." actions={<div className="flex items-center gap-2">
            <div className="w-40">
              <FilterSelect aria-label="Filter transaction status" value={status} onChange={(val) => {
                setStatus(val);
                setPage(1);
            }} options={[
                { value: "", label: "All statuses" },
                { value: "confirmed", label: "Confirmed" },
                { value: "processing", label: "Processing" },
                { value: "completed", label: "Completed" },
                { value: "cancelled", label: "Cancelled" },
            ]}/>
            </div>
            <Button variant="secondary" size="sm" disabled={transactions.length === 0} onClick={() => exportCsv(transactions)} leftIcon={<Download size={13} aria-hidden="true"/>}>
              Export CSV
            </Button>
          </div>}/>

      {loading ? (<Skeleton className="h-64 w-full"/>) : error ? (<EmptyState title="Unable to load transactions" description={error}/>) : transactions.length === 0 ? (<EmptyState title="No confirmed transactions yet" description="Accepted incoming requests automatically create confirmed procurement records here."/>) : (<>
          <div className="overflow-x-auto rounded-md border border-line bg-paper-raised">
            <table className="w-full min-w-[48rem] text-left text-sm">
              <thead className="border-b border-line bg-paper text-2xs uppercase tracking-[0.06em] text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-mono">Txn ID</th>
                  <th className="px-4 py-3 font-mono">Part</th>
                  <th className="px-4 py-3 font-mono">Customer</th>
                  <th className="px-4 py-3 font-mono">Industry</th>
                  <th className="px-4 py-3 font-mono">Qty</th>
                  <th className="px-4 py-3 font-mono">Total</th>
                  <th className="px-4 py-3 font-mono">Date</th>
                  <th className="px-4 py-3 font-mono">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {transactions.map((txn) => (<tr key={txn._id}>
                    <td className="part-number px-4 py-3 text-xs font-semibold text-petrol-800">{txn.transactionId}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{txn.sparePartId?.name ?? "Part"}</p>
                      <p className="part-number text-2xs text-ink-muted">{txn.sparePartId?.partNumber}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-secondary">{txn.factoryId?.companyName ?? "Factory"}</td>
                    <td className="px-4 py-3 text-xs text-ink-muted">{txn.industryId?.name ?? "—"}</td>
                    <td className="px-4 py-3 font-mono text-xs">{txn.quantity}</td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-ink">{formatMoney(txn.totalAmount)}</td>
                    <td className="px-4 py-3 text-xs text-ink-muted">{formatDate(txn.transactionDate)}</td>
                    <td className="px-4 py-3">
                      <TransactionStatusBadge status={txn.transactionStatus}/>
                    </td>
                  </tr>))}
              </tbody>
            </table>
          </div>
          {pagination.totalPages > 1 ? (<div className="flex justify-center pt-2">
              <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage}/>
            </div>) : null}
        </>)}
    </div>);
}
