"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  Clock,
  Eye,
  EyeOff,
  Factory,
  Loader2,
  Lock,
  Mail,
  Store,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/common/Button";
import { FormField } from "@/components/common/FormField";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { useToast } from "@/components/common/Toast";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { GuestOnly } from "@/components/layout/ProtectedRoute";
import { AUTH_ROUTES } from "@/constants/routes";
import { postLoginTarget, safeInternalPath } from "@/lib/authRedirect";
import { DEMO_ACCOUNTS, DEMO_AUTH_ENABLED, type DemoRole } from "@/lib/demoAuth";
import { getErrorMessage, isApiClientError } from "@/lib/errors";
import { loginSchema, type LoginValues } from "@/lib/validators";
import { useAuth } from "@/providers/AuthProvider";

const DEMO_ROLE_ICON: Record<DemoRole, LucideIcon> = {
  factory: Factory,
  supplier: Store,
};

const PRODUCT_POINTS: readonly { index: string; title: string; detail: string }[] = [
  {
    index: "01",
    title: "Industry-scoped catalogue",
    detail: "Ten verticals, each with its own machinery, component categories and specialist suppliers.",
  },
  {
    index: "02",
    title: "Verified supplier network",
    detail: "Eight supplier classifications, from OEMs and authorised dealers to refurbishment specialists.",
  },
  {
    index: "03",
    title: "SpareLink Intelligence",
    detail: "Confirmed transaction history kept visually separate from AI demand estimates.",
  },
];

/**
 * Login page (section 6): email + password against POST /auth/login, returning
 * the user to a role-appropriate `from` path. A clearly-labelled demo access
 * panel opens a local factory or supplier session when the API is not running.
 */
export function LoginView() {
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { login, loginDemo, clearAuthRedirect } = useAuth();

  /* AuthProvider navigated here itself (sign-out or 401 expiry); re-arm the
     route guards once this view has taken over the tree. */
  React.useEffect(() => {
    queueMicrotask(() => clearAuthRedirect());
  }, [clearAuthRedirect]);

  const from = safeInternalPath(searchParams.get("from"));
  const expired = searchParams.get("expired") === "1";

  const [rootError, setRootError] = React.useState<string | null>(null);
  const [rootHint, setRootHint] = React.useState<string | null>(null);
  const [showPassword, setShowPassword] = React.useState(false);
  const [demoPending, setDemoPending] = React.useState<DemoRole | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onSubmit",
  });

  const onSubmit = handleSubmit(async (values) => {
    setRootError(null);
    setRootHint(null);
    try {
      const response = await login(values);
      const firstName = response.user.name.split(/\s+/)[0] ?? response.user.name;
      toast({
        tone: "success",
        title: `Welcome back, ${firstName}`,
        description: "Signed in. Opening your workspace.",
      });
      // GuestOnly redirects once auth state flips to authenticated.
    } catch (error) {
      if (isApiClientError(error)) {
        let boundToField = false;
        for (const field of ["email", "password"] as const) {
          const message = error.fieldErrors[field]?.[0];
          if (message) {
            setError(field, { type: "server", message });
            boundToField = true;
          }
        }
        if (!boundToField) {
          setRootError(error.message);
          if (error.status === 0) {
            setRootHint(
              "The SpareLink API is not reachable right now. Check that the backend is running, or use a demo account below.",
            );
          }
        }
      } else {
        setRootError(getErrorMessage(error, "Sign in failed. Please try again."));
      }
    }
  });

  const handleDemo = (role: DemoRole) => {
    setRootError(null);
    setRootHint(null);
    setDemoPending(role);
    try {
      loginDemo(role);
      const account = DEMO_ACCOUNTS.find((item) => item.role === role);
      toast({
        tone: "info",
        title: `Signed in as ${account?.label ?? "demo"}`,
        description: `${account?.organisation ?? "SpareLink"} · local demo session.`,
      });
      // GuestOnly redirects to postLoginTarget(from, session.user.role).
    } catch (error) {
      setRootError(getErrorMessage(error, "Demo sign-in is unavailable."));
      setDemoPending(null);
    }
  };

  const busy = isSubmitting || demoPending !== null;

  return (
    <div className="grid min-h-dvh bg-paper lg:grid-cols-[minmax(0,45%)_minmax(0,1fr)]">
      {/* Blueprint brand panel ≥ lg */}
      <aside className="blueprint-grid-dark relative hidden flex-col justify-between overflow-hidden border-r border-petrol-900 bg-blueprint p-10 text-blueprint-ink lg:flex xl:p-14">
        <svg
          aria-hidden="true"
          viewBox="0 0 400 400"
          fill="none"
          className="pointer-events-none absolute -bottom-28 -right-28 size-[26rem] text-blueprint-line/25"
        >
          <circle cx="200" cy="200" r="190" stroke="currentColor" strokeWidth="1" />
          <circle cx="200" cy="200" r="150" stroke="currentColor" strokeWidth="1" strokeDasharray="4 6" />
          <circle cx="200" cy="200" r="96" stroke="currentColor" strokeWidth="1" />
          <circle cx="200" cy="200" r="56" stroke="currentColor" strokeWidth="1" />
          <path d="M200 0v400M0 200h400" stroke="currentColor" strokeWidth="1" />
        </svg>

        <Link href="/" aria-label="SpareLink home" className="relative inline-flex w-fit rounded-sm">
          <BrandLogo variant="light" size="lg" />
        </Link>

        <div className="relative max-w-md">
          <p className="spec-label text-blueprint-line">Factory &amp; supplier workspaces</p>
          <p className="mt-3 font-display text-display-lg font-bold leading-[0.95] text-paper-raised">
            Find the Part.
            <br />
            Reduce the Stoppage.
          </p>
          <p className="mt-5 max-w-sm text-base leading-relaxed text-blueprint-ink/85">
            Discover specialised suppliers, source critical spare parts and predict your future
            procurement needs with AI.
          </p>

          <ul className="mt-9 divide-y divide-blueprint-line/25 border-y border-blueprint-line/25">
            {PRODUCT_POINTS.map((point) => (
              <li key={point.index} className="flex gap-4 py-3.5">
                <span className="spec-label w-6 shrink-0 pt-0.5 text-blueprint-line">{point.index}</span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-paper-raised">{point.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-blueprint-ink/75">
                    {point.detail}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="spec-label relative text-blueprint-line">One sign-in for factories and suppliers</p>
      </aside>

      {/* Form panel */}
      <div className="flex min-h-dvh flex-col">
        <div className="flex items-center justify-between gap-4 px-5 pt-5 sm:px-8 lg:justify-end lg:pt-6">
          <Link href="/" aria-label="SpareLink home" className="rounded-sm lg:hidden">
            <BrandLogo />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Back to SpareLink
          </Link>
        </div>

        <div className="flex flex-1 items-start justify-center px-5 pb-12 pt-8 sm:px-8 lg:items-center lg:pt-4">
          <div className="w-full max-w-[26rem]">
            <GuestOnly target={(user) => postLoginTarget(from, user.role)}>
              <p className="spec-label text-petrol-700">Account access</p>
              <h1 className="mt-1.5 font-display text-display-sm font-bold leading-none text-ink">
                Sign in to SpareLink
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                Use your factory or supplier account. We&rsquo;ll open the right workspace
                automatically.
              </p>

              {expired ? (
                <div
                  role="status"
                  className="mt-5 flex items-start gap-2.5 rounded-md border border-amber-line bg-amber-soft px-3.5 py-3 text-sm text-amber-ink"
                >
                  <Clock size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <p className="min-w-0 leading-relaxed">
                    Your session expired. Sign in again
                    {from ? " to return to the page you were on" : ""}.
                  </p>
                </div>
              ) : null}

              <form noValidate onSubmit={onSubmit} className="mt-6 space-y-4">
                {rootError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-md border border-danger-line bg-danger-soft px-3.5 py-3 text-sm text-danger"
                  >
                    <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-medium leading-relaxed">{rootError}</p>
                      {rootHint ? (
                        <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{rootHint}</p>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                <FormField name="email" label="Email address" required error={errors.email?.message}>
                  {({ invalid, ...field }) => (
                    <div className="relative">
                      <Mail
                        size={15}
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
                      />
                      <input
                        {...field}
                        {...register("email")}
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        placeholder="you@company.in"
                        className={fieldControlClass({ invalid, className: "pl-9" })}
                      />
                    </div>
                  )}
                </FormField>

                <FormField name="password" label="Password" required error={errors.password?.message}>
                  {({ invalid, ...field }) => (
                    <div className="relative">
                      <Lock
                        size={15}
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
                      />
                      <input
                        {...field}
                        {...register("password")}
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        className={fieldControlClass({ invalid, className: "pl-9 pr-10" })}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((visible) => !visible)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        className="absolute right-1.5 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-sm text-ink-faint transition-colors hover:bg-paper-sunk hover:text-ink"
                      >
                        {showPassword ? (
                          <EyeOff size={15} aria-hidden="true" />
                        ) : (
                          <Eye size={15} aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  )}
                </FormField>

                <Button
                  type="submit"
                  size="lg"
                  fullWidth
                  loading={isSubmitting}
                  loadingText="Signing in…"
                  disabled={demoPending !== null}
                  rightIcon={<ArrowRight size={16} aria-hidden="true" />}
                  className="mt-1"
                >
                  Sign in
                </Button>
              </form>

              <p className="mt-5 text-sm text-ink-muted">
                New to SpareLink?{" "}
                <Link
                  href={AUTH_ROUTES.registerFactory}
                  className="font-medium text-petrol-700 underline-offset-4 hover:underline"
                >
                  Register your factory
                </Link>{" "}
                or{" "}
                <Link
                  href={AUTH_ROUTES.registerSupplier}
                  className="font-medium text-petrol-700 underline-offset-4 hover:underline"
                >
                  register as a supplier
                </Link>
                .
              </p>

              {DEMO_AUTH_ENABLED ? (
                <section
                  aria-labelledby="demo-access-heading"
                  className="mt-7 rounded-md border border-dashed border-line-strong bg-paper-raised p-4"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 id="demo-access-heading" className="spec-label text-petrol-700">
                      Demo access
                    </h2>
                    <span className="text-xs text-ink-faint">No backend required</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    API not running? Open a local demo session to explore each workspace. Demo
                    sessions are stored on this device and skip live API calls.
                  </p>
                  <div className="mt-3 grid gap-2">
                    {DEMO_ACCOUNTS.map((account) => {
                      const Icon = DEMO_ROLE_ICON[account.role];
                      const pending = demoPending === account.role;
                      return (
                        <button
                          key={account.role}
                          type="button"
                          onClick={() => handleDemo(account.role)}
                          disabled={busy}
                          aria-busy={pending || undefined}
                          className="group flex w-full items-center gap-3 rounded-md border border-line bg-paper-elevated px-3 py-2.5 text-left transition-colors hover:border-petrol-600 hover:bg-petrol-50 disabled:cursor-progress disabled:opacity-60"
                        >
                          <span
                            aria-hidden="true"
                            className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-blueprint text-blueprint-ink"
                          >
                            <Icon size={15} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-baseline gap-x-2">
                              <span className="text-sm font-semibold text-ink">{account.label}</span>
                              <span className="spec-label">{account.userName}</span>
                            </span>
                            <span className="block truncate text-xs text-ink-muted">
                              {account.organisation}
                            </span>
                          </span>
                          {pending ? (
                            <Loader2
                              size={15}
                              aria-hidden="true"
                              className="shrink-0 animate-spin-slow text-petrol-600"
                            />
                          ) : (
                            <ArrowRight
                              size={15}
                              aria-hidden="true"
                              className="shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-petrol-700"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>
              ) : null}
            </GuestOnly>
          </div>
        </div>
      </div>
    </div>
  );
}
