"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog } from "radix-ui";
import { ArrowRight, LayoutDashboard, LogOut, Menu, X } from "lucide-react";

import { Button } from "@/components/common/Button";
import { AUTH_ROUTES, PUBLIC_NAV_ITEMS, PUBLIC_ROUTES, roleHome } from "@/constants/routes";
import { cn, initials } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";

import { BrandLogo } from "./BrandLogo";
import { UserMenu } from "./UserMenu";

function isNavItemActive(href: string, pathname: string | null): boolean {
  if (!pathname) return false;
  if (href === PUBLIC_ROUTES.industries || href === PUBLIC_ROUTES.suppliers) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }
  return false;
}

export interface PublicNavbarProps {
  className?: string;
}

/**
 * Public site header (section 5.1). Brand, the four public links, and an auth
 * area that adapts: Login / Register actions for visitors, or an "Open
 * dashboard" action plus the account menu for signed-in users. Collapses to a
 * right-hand slide-over drawer below lg.
 */
export function PublicNavbar({ className }: PublicNavbarProps) {
  const pathname = usePathname();
  const { status, isAuthenticated, user, role, factoryProfile, supplierProfile, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const closeMobile = () => setMobileOpen(false);

  const loading = status === "loading";
  const signedIn = !loading && isAuthenticated && user !== null;
  const visitor = !loading && !isAuthenticated;
  const workspaceHref = roleHome(role ?? "factory");
  const roleLabel = role === "supplier" ? "Supplier workspace" : "Factory workspace";
  const orgName =
    role === "factory"
      ? (factoryProfile?.companyName ?? user?.name)
      : role === "supplier"
        ? (supplierProfile?.businessName ?? user?.name)
        : user?.name;

  return (
    <header className={cn("sticky top-0 z-40 border-b border-line bg-paper", className)}>
      <div className="mx-auto flex h-16 max-w-shell items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href={PUBLIC_ROUTES.home} aria-label="SpareLink home" className="shrink-0 rounded-sm">
          <BrandLogo />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-7 lg:flex">
          {PUBLIC_NAV_ITEMS.map((item) => {
            const active = isNavItemActive(item.href, pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex h-8 items-center text-sm font-medium transition-colors",
                  active ? "text-petrol-800" : "text-ink-secondary hover:text-ink",
                )}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-x-0 -bottom-1 h-0.5 rounded-pill transition-colors",
                    active ? "bg-petrol-600" : "bg-transparent",
                  )}
                />
              </Link>
            );
          })}
        </nav>

        {/* Desktop auth area */}
        <div className="hidden items-center gap-2 lg:flex">
          {loading ? (
            <span aria-hidden="true" className="h-8 w-56 animate-skeleton rounded-md bg-paper-sunk" />
          ) : signedIn ? (
            <>
              <Button asChild variant="primary" size="sm">
                <Link href={workspaceHref}>
                  <LayoutDashboard size={14} aria-hidden="true" />
                  Open dashboard
                </Link>
              </Button>
              <UserMenu align="end" />
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href={AUTH_ROUTES.login}>Login</Link>
              </Button>
              <Button asChild variant="secondary" size="sm">
                <Link href={AUTH_ROUTES.registerSupplier}>Register Supplier</Link>
              </Button>
              <Button asChild variant="primary" size="sm">
                <Link href={AUTH_ROUTES.registerFactory}>Register Factory</Link>
              </Button>
            </>
          )}
        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-1.5 lg:hidden">
          {signedIn ? <UserMenu align="end" /> : null}
          {visitor ? (
            <Button asChild variant="ghost" size="sm">
              <Link href={AUTH_ROUTES.login}>Login</Link>
            </Button>
          ) : null}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open site menu"
            aria-expanded={mobileOpen}
            className="inline-flex size-9 items-center justify-center rounded-md border border-line bg-paper-raised text-ink-secondary shadow-card transition-colors hover:border-line-strong hover:text-ink"
          >
            <Menu size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/55 data-[state=open]:animate-fade-in lg:hidden" />
          <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-[min(21rem,88vw)] flex-col border-l border-line-strong bg-paper-raised shadow-drawer outline-none data-[state=open]:animate-drawer-in-right lg:hidden">
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-4">
              <BrandLogo />
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close site menu"
                  className="inline-flex size-9 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-paper-sunk hover:text-ink"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>

            <Dialog.Title className="sr-only">Site navigation</Dialog.Title>
            <Dialog.Description className="sr-only">
              Links to SpareLink public pages and account actions.
            </Dialog.Description>

            <nav aria-label="Mobile primary" className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
              <ul className="divide-y divide-line-soft border-y border-line-soft">
                {PUBLIC_NAV_ITEMS.map((item, index) => {
                  const active = isNavItemActive(item.href, pathname);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={closeMobile}
                        aria-current={active ? "page" : undefined}
                        className="group flex items-center justify-between gap-3 py-3.5"
                      >
                        <span className="flex items-baseline gap-3">
                          <span className="spec-label w-5 shrink-0">{String(index + 1).padStart(2, "0")}</span>
                          <span
                            className={cn(
                              "font-display text-2xl font-bold leading-none transition-colors",
                              active ? "text-petrol-800" : "text-ink group-hover:text-petrol-800",
                            )}
                          >
                            {item.label}
                          </span>
                        </span>
                        <ArrowRight
                          size={16}
                          aria-hidden="true"
                          className="shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-petrol-700"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="shrink-0 space-y-2.5 border-t border-line bg-paper px-5 py-4">
              {signedIn ? (
                <>
                  <div className="flex items-center gap-2.5 pb-1.5">
                    <span
                      aria-hidden="true"
                      className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-petrol-700 font-mono text-xs font-semibold text-paper-raised"
                    >
                      {initials(user.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold leading-tight text-ink">{orgName}</p>
                      <p className="spec-label mt-0.5 block">{roleLabel}</p>
                    </div>
                  </div>
                  <Button asChild variant="primary" size="md" fullWidth>
                    <Link href={workspaceHref} onClick={closeMobile}>
                      <LayoutDashboard size={15} aria-hidden="true" />
                      Open dashboard
                    </Link>
                  </Button>
                  <Button
                    variant="secondary"
                    size="md"
                    fullWidth
                    leftIcon={<LogOut size={14} aria-hidden="true" />}
                    onClick={() => {
                      closeMobile();
                      logout();
                    }}
                  >
                    Sign out
                  </Button>
                </>
              ) : (
                <>
                  <p className="spec-label pb-1">Account</p>
                  <Button asChild variant="primary" size="md" fullWidth>
                    <Link href={AUTH_ROUTES.registerFactory} onClick={closeMobile}>
                      Register Factory
                    </Link>
                  </Button>
                  <Button asChild variant="secondary" size="md" fullWidth>
                    <Link href={AUTH_ROUTES.registerSupplier} onClick={closeMobile}>
                      Register Supplier
                    </Link>
                  </Button>
                  <Button asChild variant="ghost" size="md" fullWidth>
                    <Link href={AUTH_ROUTES.login} onClick={closeMobile}>
                      Login
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </header>
  );
}
