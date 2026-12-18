/**
 * Helpers for post-login and guard redirects (sections 2.4 and 6).
 * Only same-origin absolute paths are accepted; protocol-relative URLs and
 * auth routes are rejected to avoid open redirects and loops.
 */

import { roleHome } from "@/constants/routes";
import type { Role } from "@/types";

export function safeInternalPath(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  const path = value.split(/[?#]/)[0] ?? "";
  if (path === "/login" || path.startsWith("/login/")) return null;
  return value;
}

function belongsToOtherRoleArea(path: string, role: Role): boolean {
  if (role === "factory") return path === "/supplier" || path.startsWith("/supplier/");
  if (role === "supplier") return path === "/factory" || path.startsWith("/factory/");
  return false;
}

/**
 * Resolve where to send a user after sign-in: honour `from` when it is a safe
 * internal path in the user's own area (or a public page), otherwise the
 * role's dashboard overview.
 */
export function postLoginTarget(from: string | null | undefined, role: Role): string {
  const safe = safeInternalPath(from);
  if (!safe) return roleHome(role);
  const path = safe.split(/[?#]/)[0] ?? safe;

  if (role === "admin") return path === "/" || !path.startsWith("/factory") && !path.startsWith("/supplier") ? safe : roleHome(role);
  if (belongsToOtherRoleArea(path, role)) return roleHome(role);
  if (role === "factory" && (path === "/factory" || path.startsWith("/factory/"))) return safe;
  if (role === "supplier" && (path === "/supplier" || path.startsWith("/supplier/"))) return safe;
  if (path === "/factory" || path.startsWith("/factory/") || path === "/supplier" || path.startsWith("/supplier/")) {
    return roleHome(role);
  }
  return safe;
}
