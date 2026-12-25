"use client";
import * as React from "react";
import { Landmark, PlusCircle, ShieldCheck, Trash2 } from "lucide-react";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { FormField } from "@/components/common/FormField";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { useToast } from "@/components/common/Toast";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { getErrorMessage } from "@/lib/errors";
import { useAuth } from "@/providers/AuthProvider";
import { sparebucksService } from "@/services";
import { BankVerificationBadge } from "./SpareBucksBadges";
import { SpareBucksSubNav } from "./SpareBucksSubNav";

export function BankAccountsView() {
    const { isDemo } = useAuth();
    const { toast } = useToast();

    const [accounts, setAccounts] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);

    const [holderName, setHolderName] = React.useState("");
    const [accountNumber, setAccountNumber] = React.useState("");
    const [ifsc, setIfsc] = React.useState("");
    const [bankName, setBankName] = React.useState("");
    const [isDefault, setIsDefault] = React.useState(true);
    const [adding, setAdding] = React.useState(false);

    const [verifyingId, setVerifyingId] = React.useState(null);
    const [deleteTarget, setDeleteTarget] = React.useState(null);

    const loadAccounts = React.useCallback(async () => {
        if (isDemo) {
            setLoading(false);
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const list = await sparebucksService.listBankAccounts();
            setAccounts(Array.isArray(list) ? list : []);
        } catch (err) {
            setError(getErrorMessage(err, "Unable to load bank accounts."));
        } finally {
            setLoading(false);
        }
    }, [isDemo]);

    React.useEffect(() => {
        void loadAccounts();
    }, [loadAccounts]);

    const handleAdd = async (e) => {
        e.preventDefault();
        setAdding(true);
        try {
            await sparebucksService.addBankAccount({
                accountHolderName: holderName.trim(),
                accountNumber: accountNumber.replace(/\s+/g, ""),
                ifsc: ifsc.trim().toUpperCase(),
                bankName: bankName.trim(),
                isDefault,
            });
            setHolderName("");
            setAccountNumber("");
            setIfsc("");
            setBankName("");
            toast({ tone: "success", title: "Bank account saved (AES-256-GCM encrypted)" });
            await loadAccounts();
        } catch (err) {
            toast({
                tone: "error",
                title: "Couldn't add bank account",
                description: getErrorMessage(err, "Check account number (9–18 digits) and IFSC format."),
            });
        } finally {
            setAdding(false);
        }
    };

    const handleVerify = async (bank) => {
        setVerifyingId(bank._id);
        try {
            const res = await sparebucksService.verifyBankAccount(bank._id);
            toast({
                tone: res.account?.verificationStatus === "verified" ? "success" : "info",
                title: `Verification status: ${res.account?.verificationStatus}`,
                description: res.verificationNotice || "Bank account updated.",
            });
            await loadAccounts();
        } catch (err) {
            toast({ tone: "error", title: "Verification failed", description: getErrorMessage(err) });
        } finally {
            setVerifyingId(null);
        }
    };

    const handleDeleteConfirm = async () => {
        if (!deleteTarget) return;
        try {
            await sparebucksService.deleteBankAccount(deleteTarget._id);
            toast({ tone: "success", title: "Bank account removed" });
            setDeleteTarget(null);
            await loadAccounts();
        } catch (err) {
            toast({
                tone: "error",
                title: "Cannot remove account",
                description: getErrorMessage(err, "Account may be linked to an active settlement."),
            });
            throw err;
        }
    };

    return (
        <div>
            <header className="mb-5">
                <h1 className="font-display text-3xl font-bold leading-none text-ink">
                    Bank Accounts
                </h1>
                <p className="mt-1.5 text-xs text-ink-muted">
                    Account numbers and IFSC codes are encrypted and masked in display.
                </p>
            </header>

            <SpareBucksSubNav role="supplier" />

            {isDemo ? (
                <EmptyState
                    icon={Landmark}
                    title="Live supplier account required"
                    description="Sign in with a real supplier account to add and verify settlement bank accounts."
                />
            ) : (
                <div className="grid gap-6 lg:grid-cols-12">
                    <form
                        onSubmit={handleAdd}
                        className="space-y-4 rounded-md border border-line bg-paper-raised p-5 shadow-card lg:col-span-5"
                    >
                        <div className="flex items-center gap-2 text-petrol-700">
                            <PlusCircle size={16} aria-hidden="true" />
                            <h2 className="font-display text-xl font-bold text-ink">Add Bank Account</h2>
                        </div>

                        <FormField label="Account Holder Name" required>
                            {(props) => (
                                <input
                                    {...props}
                                    value={holderName}
                                    onChange={(e) => setHolderName(e.target.value)}
                                    required
                                    placeholder="Acme Industrial Spares Pvt Ltd"
                                    className={fieldControlClass()}
                                />
                            )}
                        </FormField>

                        <FormField label="Account Number (9–18 digits)" required>
                            {(props) => (
                                <input
                                    {...props}
                                    inputMode="numeric"
                                    value={accountNumber}
                                    onChange={(e) => setAccountNumber(e.target.value)}
                                    required
                                    placeholder="123456789012"
                                    className={fieldControlClass({ className: "font-mono" })}
                                />
                            )}
                        </FormField>

                        <FormField label="IFSC Code" required hint="Example: HDFC0001234">
                            {(props) => (
                                <input
                                    {...props}
                                    value={ifsc}
                                    onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                                    required
                                    placeholder="HDFC0001234"
                                    className={fieldControlClass({ className: "font-mono uppercase" })}
                                />
                            )}
                        </FormField>

                        <FormField label="Bank Name" required>
                            {(props) => (
                                <input
                                    {...props}
                                    value={bankName}
                                    onChange={(e) => setBankName(e.target.value)}
                                    required
                                    placeholder="HDFC Bank"
                                    className={fieldControlClass()}
                                />
                            )}
                        </FormField>

                        <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-secondary">
                            <input
                                type="checkbox"
                                checked={isDefault}
                                onChange={(e) => setIsDefault(e.target.checked)}
                                className="size-4 accent-petrol-600"
                            />
                            Set as default settlement account
                        </label>

                        <Button
                            type="submit"
                            variant="primary"
                            size="md"
                            fullWidth
                            loading={adding}
                            loadingText="Encrypting & saving..."
                        >
                            Add Encrypted Account
                        </Button>
                    </form>

                    <section className="space-y-4 lg:col-span-7">
                        {loading ? (
                            <Skeleton className="h-56 w-full rounded-md" />
                        ) : error ? (
                            <EmptyState tone="error" title="Couldn't load bank accounts" description={error} />
                        ) : accounts.length === 0 ? (
                            <EmptyState
                                icon={Landmark}
                                title="No bank accounts added yet"
                                description="Add and verify a bank account to enable Option B (Bank Settlement) for eligible orders."
                            />
                        ) : (
                            accounts.map((bank) => (
                                <article
                                    key={bank._id}
                                    className="rounded-md border border-line bg-paper-raised p-4 shadow-card"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="font-display text-xl font-bold text-ink">
                                                    {bank.bankName}
                                                </h3>
                                                <BankVerificationBadge status={bank.verificationStatus} />
                                                {bank.isDefault ? <Badge tone="primary" size="sm">Default</Badge> : null}
                                            </div>
                                            <p className="mt-1 text-sm text-ink-secondary">
                                                {bank.accountHolderName}
                                            </p>
                                            <p className="mt-1.5 font-mono text-xs text-ink-muted">
                                                Account: <span className="font-semibold text-ink">{bank.maskedAccountNumber}</span> · IFSC: <span className="font-semibold text-ink">{bank.maskedIFSC}</span>
                                            </p>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            {bank.verificationStatus !== "verified" ? (
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    loading={verifyingId === bank._id}
                                                    leftIcon={<ShieldCheck size={14} />}
                                                    onClick={() => void handleVerify(bank)}
                                                >
                                                    Verify
                                                </Button>
                                            ) : null}
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                leftIcon={<Trash2 size={14} />}
                                                onClick={() => setDeleteTarget(bank)}
                                            >
                                                Remove
                                            </Button>
                                        </div>
                                    </div>
                                </article>
                            ))
                        )}
                    </section>
                </div>
            )}

            <ConfirmDialog
                open={Boolean(deleteTarget)}
                onOpenChange={(o) => {
                    if (!o) setDeleteTarget(null);
                }}
                tone="danger"
                title="Remove bank account?"
                description={
                    deleteTarget
                        ? `Remove ${deleteTarget.bankName} (${deleteTarget.maskedAccountNumber})? Accounts linked to active settlements cannot be removed.`
                        : ""
                }
                confirmLabel="Remove account"
                onConfirm={handleDeleteConfirm}
            />
        </div>
    );
}
