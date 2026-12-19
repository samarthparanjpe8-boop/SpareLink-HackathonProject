"use client";
import * as React from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { Button } from "@/components/common/Button";
import { ThemeToggleCard } from "@/components/common/ThemeToggleCard";
import { SupplierPageHeader } from "@/components/supplier/SupplierPageHeader";
import { AUTH_ROUTES } from "@/constants/routes";
import { useAuth } from "@/providers/AuthProvider";
export default function SupplierSettingsPage() {
    const { user, logout } = useAuth();
    return (<div className="space-y-6">
      <SupplierPageHeader title="Settings" description="Appearance, account security, session management and password recovery for your supplier workspace."/>

      <ThemeToggleCard />

      <section className="rounded-md border border-line bg-paper-raised p-5">
        <h2 className="spec-label text-petrol-700">Signed-in account</h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="spec-label">Name</dt>
            <dd className="mt-0.5 font-medium text-ink">{user?.name}</dd>
          </div>
          <div>
            <dt className="spec-label">Email</dt>
            <dd className="mt-0.5 text-ink-secondary">{user?.email}</dd>
          </div>
          <div>
            <dt className="spec-label">Role</dt>
            <dd className="mt-0.5 font-mono text-xs uppercase text-petrol-700">Supplier</dd>
          </div>
        </dl>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-line bg-paper-raised p-5">
        <div>
          <h2 className="font-display text-xl font-bold text-ink">Password &amp; recovery</h2>
          <p className="mt-1 text-sm text-ink-muted">Request a secure password reset link via email.</p>
        </div>
        <Button asChild variant="secondary" size="sm">
          <Link href={AUTH_ROUTES.forgotPassword}>Reset password</Link>
        </Button>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-line bg-paper-raised p-5">
        <div>
          <h2 className="font-display text-xl font-bold text-ink">Sign out</h2>
          <p className="mt-1 text-sm text-ink-muted">End your supplier session on this browser.</p>
        </div>
        <Button variant="danger" size="sm" onClick={() => logout()} leftIcon={<LogOut size={14} aria-hidden="true"/>}>
          Sign out
        </Button>
      </section>
    </div>);
}
