"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { useToast } from "@/components/common/Toast";
import {
  RATE_LIMITED_EVENT,
  UNAUTHORIZED_EVENT,
  clearToken,
  getToken,
  setToken,
  type RateLimitedEventDetail,
} from "@/lib/api";
import { createDemoSession, demoRoleFromToken, DEMO_AUTH_ENABLED, type DemoRole } from "@/lib/demoAuth";
import { getDemoFactoryProfile } from "@/lib/demoFactoryData";
import { isAbortError, isApiClientError } from "@/lib/errors";
import * as authService from "@/services/auth.service";
import type {
  AuthResponse,
  FactoryProfile,
  LoginInput,
  RegisterFactoryInput,
  RegisterSupplierInput,
  Role,
  SupplierProfile,
} from "@/types";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";
export type AuthProfile = FactoryProfile | SupplierProfile;

interface AuthState {
  status: AuthStatus;
  user: AuthResponse["user"] | null;
  profile: AuthProfile | null;
  token: string | null;
  isDemo: boolean;
}

const INITIAL_STATE: AuthState = {
  status: "loading",
  user: null,
  profile: null,
  token: null,
  isDemo: false,
};

const UNAUTHENTICATED_STATE: AuthState = {
  status: "unauthenticated",
  user: null,
  profile: null,
  token: null,
  isDemo: false,
};

export interface LogoutOptions {
  /** End the session because the API returned 401 (adds `expired=1` to the login URL). */
  expired?: boolean;
  /** Skip the toast (e.g. when the caller shows its own feedback). */
  silent?: boolean;
  /** Keep the user on the current page instead of navigating to /login. */
  redirect?: boolean;
}

export interface AuthContextValue {
  user: AuthResponse["user"] | null;
  profile: AuthProfile | null;
  /** Narrowed profile when the signed-in user is a factory; otherwise null. */
  factoryProfile: FactoryProfile | null;
  /** Narrowed profile when the signed-in user is a supplier; otherwise null. */
  supplierProfile: SupplierProfile | null;
  token: string | null;
  status: AuthStatus;
  /** True until the stored token has been verified (or ruled out) on mount. */
  isLoading: boolean;
  isAuthenticated: boolean;
  /** True for a locally simulated demo session (no API calls are authorised). */
  isDemo: boolean;
  role: Role | null;
  login: (input: LoginInput) => Promise<AuthResponse>;
  loginDemo: (role: DemoRole) => AuthResponse;
  registerFactory: (input: RegisterFactoryInput) => Promise<AuthResponse>;
  registerSupplier: (input: RegisterSupplierInput | FormData) => Promise<AuthResponse>;
  logout: (options?: LogoutOptions) => void;
  refreshProfile: () => Promise<AuthProfile | null>;
  /**
   * True while AuthProvider itself is navigating to /login (explicit sign-out
   * or 401 expiry). Route guards stand down during this window so their own
   * redirect cannot overwrite `?expired=1&from=…` or add `from` after logout.
   */
  authRedirecting: boolean;
  /** Called by the login view once it has mounted to re-arm the route guards. */
  clearAuthRedirect: () => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

function loginPathFor(options: { expired?: boolean; from?: string }): string {
  const params = new URLSearchParams();
  if (options.expired) params.set("expired", "1");
  if (options.from) params.set("from", options.from);
  const query = params.toString();
  return query ? `/login?${query}` : "/login";
}

/**
 * Authentication state (section 2.4).
 *
 * - Hydrates from the token in localStorage (`sparelink_token`) via GET /auth/me
 *   on mount, or from a demo fixture when the token is `demo:<role>`.
 * - Listens for `sparelink:unauthorized` (dispatched by the fetch wrapper on
 *   any 401) to end the session, toast "Session expired" once and redirect to
 *   /login?expired=1&from=<current path>.
 * - Listens for `sparelink:rate-limited` (429) and surfaces one toast.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { toast } = useToast();
  const [state, setState] = React.useState<AuthState>(INITIAL_STATE);
  const stateRef = React.useRef<AuthState>(INITIAL_STATE);
  const [authRedirecting, setAuthRedirecting] = React.useState(false);
  const clearAuthRedirect = React.useCallback(() => setAuthRedirecting(false), []);

  const applyState = React.useCallback((next: AuthState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  /* Hydrate the session once on mount. The microtask lets hydration commit
     before client-only session state replaces the server snapshot. */
  React.useEffect(() => {
    let cancelled = false;
    const token = getToken();
    const finish = (next: AuthState) => {
      if (cancelled) return;
      stateRef.current = next;
      setState(next);
    };

    const bootstrap = async () => {
      await Promise.resolve();
      if (cancelled) return;
      if (!token) {
        finish(UNAUTHENTICATED_STATE);
        return;
      }

      const demoRole = demoRoleFromToken(token);
      if (demoRole) {
        const session = createDemoSession(demoRole);
        finish({ status: "authenticated", user: session.user, profile: session.profile, token: session.token, isDemo: true });
        return;
      }

      try {
        const result = await authService.me();
        finish({ status: "authenticated", user: result.user, profile: result.profile, token, isDemo: false });
      } catch (error) {
        if (cancelled || isAbortError(error)) return;
        finish(UNAUTHENTICATED_STATE);
        if (isApiClientError(error) && error.status === 401) {
          toast({
            id: "session-expired",
            tone: "warning",
            title: "Session expired",
            description: "Sign in again to continue.",
          });
        } else {
          toast({
            id: "session-restore-failed",
            tone: "warning",
            title: "Session could not be restored",
            description:
              error instanceof Error && error.message
                ? error.message
                : "The SpareLink API did not respond. Sign in again to continue.",
          });
        }
      }
    };

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [toast]);

  /* 401 from any service call: end the session once, notify, redirect back. */
  React.useEffect(() => {
    const handleUnauthorized = () => {
      const current = stateRef.current;
      if (current.status !== "authenticated") return;
      applyState(UNAUTHENTICATED_STATE);
      const onLogin = window.location.pathname.startsWith("/login");
      if (onLogin) return;
      const from = `${window.location.pathname}${window.location.search}`;
      setAuthRedirecting(true);
      toast({
        id: "session-expired",
        tone: "warning",
        title: "Session expired",
        description: "Your session is no longer valid. Sign in again to continue where you left off.",
      });
      router.replace(loginPathFor({ expired: true, from }));
    };

    const handleRateLimited = (event: Event) => {
      const detail = (event as CustomEvent<RateLimitedEventDetail>).detail;
      toast({
        id: "rate-limited",
        tone: "warning",
        title: "Too many requests",
        description: detail?.message ?? "Please wait a moment before trying again.",
      });
    };

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    window.addEventListener(RATE_LIMITED_EVENT, handleRateLimited);
    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
      window.removeEventListener(RATE_LIMITED_EVENT, handleRateLimited);
    };
  }, [applyState, router, toast]);

  const adoptSession = React.useCallback(
    (response: AuthResponse, isDemo: boolean): AuthResponse => {
      setToken(response.token);
      setAuthRedirecting(false);
      applyState({
        status: "authenticated",
        user: response.user,
        profile: response.profile,
        token: response.token,
        isDemo,
      });
      return response;
    },
    [applyState],
  );

  const login = React.useCallback(
    async (input: LoginInput) => {
      const response = await authService.login(input);
      return adoptSession(response, false);
    },
    [adoptSession],
  );

  const loginDemo = React.useCallback(
    (role: DemoRole) => {
      if (!DEMO_AUTH_ENABLED) {
        throw new Error("Demo sign-in is disabled. Set NEXT_PUBLIC_AUTH_DEMO_MODE=true to enable it.");
      }
      return adoptSession(createDemoSession(role), true);
    },
    [adoptSession],
  );

  const registerFactory = React.useCallback(
    async (input: RegisterFactoryInput) => {
      const response = await authService.registerFactory(input);
      return adoptSession(response, false);
    },
    [adoptSession],
  );

  const registerSupplier = React.useCallback(
    async (input: RegisterSupplierInput | FormData) => {
      const response = await authService.registerSupplier(input);
      return adoptSession(response, false);
    },
    [adoptSession],
  );

  const logout = React.useCallback(
    (options?: LogoutOptions) => {
      const { expired = false, silent = false, redirect = true } = options ?? {};
      const wasAuthenticated = stateRef.current.status === "authenticated";
      const onLogin = window.location.pathname.startsWith("/login");
      const shouldNavigate = redirect && !onLogin;
      clearToken();
      if (shouldNavigate) setAuthRedirecting(true);
      applyState(UNAUTHENTICATED_STATE);
      if (!silent && wasAuthenticated) {
        toast({
          id: "auth-status",
          tone: expired ? "warning" : "info",
          title: expired ? "Session expired" : "Signed out",
          description: expired
            ? "Sign in again to continue."
            : "You have been signed out on this device.",
        });
      }
      if (!shouldNavigate) return;
      if (expired) {
        const from = `${window.location.pathname}${window.location.search}`;
        router.replace(loginPathFor({ expired: true, from }));
      } else {
        router.replace("/login");
      }
    },
    [applyState, router, toast],
  );

  const refreshProfile = React.useCallback(async (): Promise<AuthProfile | null> => {
    const current = stateRef.current;
    if (current.status !== "authenticated") return null;
    if (current.isDemo && current.token) {
      const role = demoRoleFromToken(current.token) ?? (current.user?.role === "supplier" ? "supplier" : "factory");
      const session = createDemoSession(role);
      const nextProfile = role === "factory" ? getDemoFactoryProfile() : session.profile;
      applyState({ ...current, user: session.user, profile: nextProfile });
      return nextProfile;
    }
    const result = await authService.me();
    const latest = stateRef.current;
    if (latest.status === "authenticated") {
      applyState({ ...latest, user: result.user, profile: result.profile });
    }
    return result.profile;
  }, [applyState]);

  const value = React.useMemo<AuthContextValue>(() => {
    const role = state.user?.role ?? null;
    return {
      user: state.user,
      profile: state.profile,
      factoryProfile: role === "factory" ? (state.profile as FactoryProfile | null) : null,
      supplierProfile: role === "supplier" ? (state.profile as SupplierProfile | null) : null,
      token: state.token,
      status: state.status,
      isLoading: state.status === "loading",
      isAuthenticated: state.status === "authenticated" && state.user !== null,
      isDemo: state.isDemo,
      role,
      login,
      loginDemo,
      registerFactory,
      registerSupplier,
      logout,
      refreshProfile,
      authRedirecting,
      clearAuthRedirect,
    };
  }, [
    state,
    login,
    loginDemo,
    registerFactory,
    registerSupplier,
    logout,
    refreshProfile,
    authRedirecting,
    clearAuthRedirect,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider> (mounted by AppProviders in src/app/layout.tsx).");
  }
  return context;
}
