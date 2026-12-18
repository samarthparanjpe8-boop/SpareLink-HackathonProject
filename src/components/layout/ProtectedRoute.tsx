"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { roleHome } from "@/constants/routes";
import { useAuth, type AuthContextValue } from "@/providers/AuthProvider";
import type { Role } from "@/types";

import { BrandMark } from "./BrandLogo";

/** Full-screen status panel shown while a session is verified or a redirect is pending. */
export function RouteLoader({ label = "Verifying your session…" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="blueprint-grid flex min-h-dvh flex-col items-center justify-center gap-5 bg-paper px-6"
    >
      <BrandMark className="size-10" />
      <div className="flex items-center gap-2.5 rounded-md border border-line bg-paper-raised px-4 py-2.5 shadow-card">
        <Loader2 size={15} aria-hidden="true" className="animate-spin-slow text-petrol-600" />
        <span className="spec-label text-ink-secondary">{label}</span>
      </div>
    </div>
  );
}

function RedirectTo({ to, label }: { to: string; label: string }) {
  const router = useRouter();
  React.useEffect(() => {
    router.replace(to);
  }, [router, to]);
  return <RouteLoader label={label} />;
}

function loginRedirectTarget(pathname: string | null): string {
  if (!pathname || pathname === "/" || pathname.startsWith("/login")) return "/login";
  return `/login?from=${encodeURIComponent(pathname)}`;
}

export interface ProtectedRouteProps {
  children: React.ReactNode;
}

/**
 * Requires an authenticated session (section 2.4). Shows the full-screen
 * loader while the stored token is verified, and otherwise redirects to
 * /login?from=<current path> so the user returns after signing in.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { status, isAuthenticated, authRedirecting } = useAuth();
  const pathname = usePathname();

  if (status === "loading") return <RouteLoader label="Verifying your session…" />;
  if (!isAuthenticated) {
    // AuthProvider is already navigating (sign-out or 401 expiry); wait for it
    // rather than issuing a competing redirect that would drop its query.
    if (authRedirecting) return <RouteLoader label="Redirecting to sign in…" />;
    return <RedirectTo to={loginRedirectTarget(pathname)} label="Redirecting to sign in…" />;
  }
  return <>{children}</>;
}

export interface RoleRouteProps {
  /** Role(s) allowed in this route group (e.g. "factory" for /factory/*). */
  allow: Role | readonly Role[];
  children: React.ReactNode;
}

/**
 * Role guard (section 2.4). Cross-role navigation attempts are redirected to
 * the signed-in user's own workspace overview rather than showing a 403.
 */
export function RoleRoute({ allow, children }: RoleRouteProps) {
  const { status, isAuthenticated, user, authRedirecting } = useAuth();
  const pathname = usePathname();
  const allowed: readonly Role[] = typeof allow === "string" ? [allow] : allow;

  if (status === "loading") return <RouteLoader label="Verifying your session…" />;
  if (!isAuthenticated || !user) {
    if (authRedirecting) return <RouteLoader label="Redirecting to sign in…" />;
    return <RedirectTo to={loginRedirectTarget(pathname)} label="Redirecting to sign in…" />;
  }
  if (!allowed.includes(user.role)) {
    const target = roleHome(user.role);
    if (target === pathname) return <>{children}</>;
    return <RedirectTo to={target} label="Taking you to your workspace…" />;
  }
  return <>{children}</>;
}

export interface GuestOnlyProps {
  children: React.ReactNode;
  /** Where to send an already-authenticated user; defaults to their role dashboard. */
  target?: (user: NonNullable<AuthContextValue["user"]>) => string;
}

/**
 * Inverse guard for /login (and later the register pages): an authenticated
 * visitor is sent straight to their workspace instead of seeing the form.
 */
export function GuestOnly({ children, target }: GuestOnlyProps) {
  const { status, isAuthenticated, user } = useAuth();
  if (status === "authenticated" && isAuthenticated && user) {
    return <RedirectTo to={target ? target(user) : roleHome(user.role)} label="Opening your workspace…" />;
  }
  return <>{children}</>;
}
