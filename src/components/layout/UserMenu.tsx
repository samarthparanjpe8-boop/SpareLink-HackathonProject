"use client";

import * as React from "react";
import Link from "next/link";
import { DropdownMenu } from "radix-ui";
import { Building, ChevronDown, LayoutDashboard, LogOut, Settings } from "lucide-react";

import { Badge } from "@/components/common/Badge";
import { FACTORY_ROUTES, SUPPLIER_ROUTES, roleHome } from "@/constants/routes";
import { useAuth } from "@/providers/AuthProvider";
import { cn, initials } from "@/lib/utils";

const ITEM_CLASS =
  "flex cursor-pointer select-none items-center gap-2.5 rounded-sm px-2.5 py-2 text-sm font-medium text-ink-secondary outline-none transition-colors data-[highlighted]:bg-paper-sunk data-[highlighted]:text-ink";

export interface UserMenuProps {
  /** Dropdown alignment relative to the trigger. */
  align?: "start" | "end";
  /** Show the organisation name and role beside the avatar (topbar). */
  showName?: boolean;
  className?: string;
}

/**
 * Account menu shared by the dashboard topbar and the public navbar: avatar
 * trigger, identity header, role-appropriate workspace links and sign out.
 */
export function UserMenu({ align = "end", showName = false, className }: UserMenuProps) {
  const { user, factoryProfile, supplierProfile, role, isDemo, logout } = useAuth();
  if (!user) return null;

  const displayName =
    role === "factory"
      ? (factoryProfile?.companyName ?? user.name)
      : role === "supplier"
        ? (supplierProfile?.businessName ?? user.name)
        : user.name;
  const roleLabel = role === "factory" ? "Factory account" : role === "supplier" ? "Supplier account" : "Account";
  const hasWorkspace = role === "factory" || role === "supplier";
  const profileHref = role === "supplier" ? SUPPLIER_ROUTES.profile : FACTORY_ROUTES.profile;
  const settingsHref = role === "supplier" ? SUPPLIER_ROUTES.settings : FACTORY_ROUTES.settings;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-md border border-transparent pl-0.5 pr-1.5 text-left transition-colors hover:border-line hover:bg-paper-sunk data-[state=open]:border-line-strong data-[state=open]:bg-paper-elevated",
            className,
          )}
        >
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-petrol-700 font-mono text-xs font-semibold tracking-wide text-paper-raised"
          >
            {initials(user.name)}
          </span>
          {showName ? (
            <span className="hidden min-w-0 xl:block">
              <span className="block max-w-[9rem] truncate text-xs font-semibold leading-tight text-ink">
                {displayName}
              </span>
              <span className="spec-label block leading-tight">{roleLabel}</span>
            </span>
          ) : null}
          <ChevronDown size={14} aria-hidden="true" className="shrink-0 text-ink-faint" />
          <span className="sr-only">Open account menu for {user.name}</span>
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align={align}
          sideOffset={8}
          collisionPadding={8}
          className="z-50 w-68 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-lg border border-line-strong bg-paper-elevated p-1.5 shadow-dialog outline-none data-[state=open]:animate-scale-in"
        >
          <div className="px-2.5 pb-2 pt-1.5">
            <div className="flex items-center gap-2">
              <p className="spec-label text-petrol-700">{roleLabel}</p>
              {isDemo ? (
                <Badge tone="info" size="sm" mono={false}>
                  Demo
                </Badge>
              ) : null}
            </div>
            <p className="mt-1 truncate text-sm font-semibold text-ink">{displayName}</p>
            <p className="truncate text-xs text-ink-muted">{user.email}</p>
          </div>

          <DropdownMenu.Separator className="my-1.5 h-px bg-line-soft" />

          <DropdownMenu.Item asChild className={ITEM_CLASS}>
            <Link href={roleHome(role ?? "factory")}>
              <LayoutDashboard size={15} aria-hidden="true" className="text-ink-faint" />
              Overview
            </Link>
          </DropdownMenu.Item>
          {hasWorkspace ? (
            <>
              <DropdownMenu.Item asChild className={ITEM_CLASS}>
                <Link href={profileHref}>
                  <Building size={15} aria-hidden="true" className="text-ink-faint" />
                  {role === "supplier" ? "Business profile" : "Company profile"}
                </Link>
              </DropdownMenu.Item>
              <DropdownMenu.Item asChild className={ITEM_CLASS}>
                <Link href={settingsHref}>
                  <Settings size={15} aria-hidden="true" className="text-ink-faint" />
                  Settings
                </Link>
              </DropdownMenu.Item>
            </>
          ) : null}

          <DropdownMenu.Separator className="my-1.5 h-px bg-line-soft" />

          <DropdownMenu.Item
            onSelect={() => logout()}
            className={cn(
              ITEM_CLASS,
              "text-danger data-[highlighted]:bg-danger-soft data-[highlighted]:text-danger",
            )}
          >
            <LogOut size={15} aria-hidden="true" />
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
