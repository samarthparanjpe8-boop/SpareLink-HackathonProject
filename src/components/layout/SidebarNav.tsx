"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { navItemsForRole, type NavItem } from "@/constants/routes";
import { resolveIcon } from "@/lib/iconMap";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";

/**
 * Returns the nav item that owns the current path. Exact matches win over
 * prefix matches, and the longest prefix wins, so `/supplier/inventory/new`
 * highlights "Add Product" while `/supplier/inventory/:id/edit` highlights
 * "Inventory".
 */
export function findActiveNavItem(items: readonly NavItem[], pathname: string | null): NavItem | null {
  if (!pathname) return null;
  let best: { item: NavItem; score: number } | null = null;
  for (const item of items) {
    let score = -1;
    if (pathname === item.href) {
      score = 10_000 + item.href.length;
    } else if (item.matchPrefix) {
      const prefix = item.matchPrefix;
      if (pathname === prefix || pathname.startsWith(`${prefix}/`)) score = prefix.length;
    } else if (pathname.startsWith(`${item.href}/`)) {
      score = item.href.length;
    }
    if (score >= 0 && (!best || score > best.score)) best = { item, score };
  }
  return best?.item ?? null;
}

export interface SidebarNavProps {
  /** Override the role-derived list (defaults to FACTORY_NAV_ITEMS / SUPPLIER_NAV_ITEMS). */
  items?: readonly NavItem[];
  /** Called when any link is followed (used to close the mobile drawer). */
  onNavigate?: () => void;
  className?: string;
}

/**
 * Role-aware dashboard navigation (sections 7.1 and 8.1). Reads the signed-in
 * user's role to pick the spec-ordered nav list, marks the active route with a
 * petrol rail and sets aria-current="page".
 */
export function SidebarNav({ items, onNavigate, className }: SidebarNavProps) {
  const pathname = usePathname();
  const { role } = useAuth();
  const resolvedItems = items ?? (role ? navItemsForRole(role) : []);
  const activeItem = findActiveNavItem(resolvedItems, pathname);
  const label =
    role === "supplier" ? "Supplier workspace navigation" : role === "factory" ? "Factory workspace navigation" : "Workspace navigation";

  return (
    <nav aria-label={label} className={className}>
      <ul className="space-y-0.5">
        {resolvedItems.map((item) => {
          const Icon = resolveIcon(item.icon);
          const active = activeItem?.href === item.href;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex h-9 items-center gap-2.5 rounded-sm pl-3.5 pr-2 text-sm transition-colors duration-150",
                  active
                    ? "bg-petrol-50 font-semibold text-petrol-800"
                    : "font-medium text-ink-secondary hover:bg-paper-sunk hover:text-ink",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-y-1.5 left-0 w-[3px] rounded-pill transition-colors",
                    active ? "bg-petrol-600" : "bg-transparent",
                  )}
                />
                <Icon
                  size={16}
                  strokeWidth={active ? 2 : 1.75}
                  aria-hidden="true"
                  className={cn(
                    "shrink-0 transition-colors",
                    active ? "text-petrol-700" : "text-ink-faint group-hover:text-ink-muted",
                  )}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
