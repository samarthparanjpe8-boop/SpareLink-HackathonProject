"use client";

import * as React from "react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { ArrowLeft, LogOut, X } from "lucide-react";

import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { roleHome } from "@/constants/routes";
import { initials } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";

import { BrandLogo } from "./BrandLogo";
import { SidebarNav } from "./SidebarNav";
import { TopBar } from "./TopBar";

interface SidebarPanelProps {
  /** Called when a nav link or the public-site link is followed. */
  onNavigate?: () => void;
  /** Renders the close button inside the mobile drawer. */
  onClose?: () => void;
}

function SidebarPanel({ onNavigate, onClose }: SidebarPanelProps) {
  const { role, user, factoryProfile, supplierProfile, isDemo, logout } = useAuth();

  const roleLabel =
    role === "supplier" ? "Supplier workspace" : role === "factory" ? "Factory workspace" : "Workspace";
  const orgName =
    role === "factory"
      ? (factoryProfile?.companyName ?? user?.name)
      : role === "supplier"
        ? (supplierProfile?.businessName ?? user?.name)
        : user?.name;
  const location =
    role === "factory"
      ? [factoryProfile?.city, factoryProfile?.state].filter(Boolean).join(", ")
      : role === "supplier"
        ? [supplierProfile?.city, supplierProfile?.state].filter(Boolean).join(", ")
        : "";
  const homeHref = role ? roleHome(role) : "/";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-topbar shrink-0 items-center justify-between gap-2 border-b border-line px-4">
        <Link href={homeHref} onClick={onNavigate} aria-label="SpareLink workspace home" className="rounded-sm">
          <BrandLogo size="sm" />
        </Link>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="-mr-1 inline-flex size-8 shrink-0 items-center justify-center rounded-sm border border-transparent text-ink-muted transition-colors hover:border-line hover:bg-paper-sunk hover:text-ink"
          >
            <X size={16} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="shrink-0 border-b border-line px-4 py-3.5">
        <div className="flex items-center gap-2">
          <p className="spec-label text-petrol-700">{roleLabel}</p>
          {isDemo ? (
            <Badge tone="info" size="sm" mono={false}>
              Demo
            </Badge>
          ) : null}
        </div>
        <p title={orgName} className="mt-1 truncate font-display text-lg font-bold leading-tight text-ink">
          {orgName}
        </p>
        {location ? <p className="mt-0.5 truncate text-xs text-ink-faint">{location}</p> : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3.5">
        <SidebarNav onNavigate={onNavigate} />
      </div>

      <div className="shrink-0 space-y-3 border-t border-line bg-paper px-3 py-3.5">
        <div className="flex items-center gap-2.5 px-1">
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-sm border border-line-strong bg-paper-elevated font-mono text-xs font-semibold text-petrol-700"
          >
            {initials(user?.name ?? orgName ?? "SpareLink")}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold leading-tight text-ink">{user?.name}</p>
            <p className="truncate text-xs leading-tight text-ink-faint">{user?.email}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button asChild variant="secondary" size="sm">
            <Link href="/" onClick={onNavigate}>
              <ArrowLeft size={13} aria-hidden="true" />
              Public site
            </Link>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<LogOut size={13} aria-hidden="true" />}
            onClick={() => {
              onNavigate?.();
              logout();
            }}
          >
            Sign out
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * Shared dashboard shell for the Factory and Supplier workspaces (section 2.4):
 * fixed sidebar at lg and above, sticky topbar, and a left slide-over drawer
 * below lg. Expects an authenticated user (wrap routes in ProtectedRoute +
 * RoleRoute).
 */
export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  return (
    <div className="min-h-dvh bg-paper">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-sidebar flex-col border-r border-line bg-paper-raised lg:flex">
        <SidebarPanel />
      </aside>

      <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/55 data-[state=open]:animate-fade-in lg:hidden" />
          <Dialog.Content className="fixed inset-y-0 left-0 z-50 flex w-[min(18rem,86vw)] flex-col border-r border-line-strong bg-paper-raised shadow-drawer outline-none data-[state=open]:animate-drawer-in lg:hidden">
            <Dialog.Title className="sr-only">Workspace navigation</Dialog.Title>
            <Dialog.Description className="sr-only">
              Links to every section of your SpareLink workspace, plus sign out.
            </Dialog.Description>
            <SidebarPanel onNavigate={() => setDrawerOpen(false)} onClose={() => setDrawerOpen(false)} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <div className="flex min-h-dvh flex-col lg:pl-sidebar">
        <TopBar onOpenSidebar={() => setDrawerOpen(true)} />
        <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-shell">{children}</div>
        </main>
      </div>
    </div>
  );
}
