"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";

import { IndustrySwitcher } from "@/components/industry/IndustrySwitcher";
import { navItemsForRole } from "@/constants/routes";
import { useAuth } from "@/providers/AuthProvider";

import { NotificationBell } from "./NotificationBell";
import { findActiveNavItem } from "./SidebarNav";
import { UserMenu } from "./UserMenu";

export interface TopBarProps {
  /** Opens the mobile navigation drawer (< lg). */
  onOpenSidebar: () => void;
}

/**
 * Dashboard topbar: mobile menu trigger, current section + organisation
 * context, IndustrySwitcher, NotificationBell and the UserMenu.
 */
export function TopBar({ onOpenSidebar }: TopBarProps) {
  const pathname = usePathname();
  const { role, factoryProfile, supplierProfile } = useAuth();

  const items = role ? navItemsForRole(role) : [];
  const activeItem = findActiveNavItem(items, pathname);
  const roleLabel =
    role === "supplier" ? "Supplier workspace" : role === "factory" ? "Factory workspace" : "Workspace";
  const orgName =
    role === "factory"
      ? factoryProfile?.companyName
      : role === "supplier"
        ? supplierProfile?.businessName
        : undefined;

  return (
    <header className="sticky top-0 z-30 flex h-topbar shrink-0 items-center justify-between gap-3 border-b border-line bg-paper px-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-transparent text-ink-secondary transition-colors hover:border-line hover:bg-paper-sunk hover:text-ink lg:hidden"
        >
          <Menu size={18} aria-hidden="true" />
        </button>
        <div className="hidden min-w-0 sm:block">
          <p className="spec-label truncate">{orgName ?? roleLabel}</p>
          <p className="truncate font-display text-lg font-bold leading-tight text-ink">
            {activeItem?.label ?? "Dashboard"}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <IndustrySwitcher />
        <span aria-hidden="true" className="mx-0.5 hidden h-6 w-px bg-line sm:block" />
        <NotificationBell />
        <UserMenu align="end" showName />
      </div>
    </header>
  );
}
