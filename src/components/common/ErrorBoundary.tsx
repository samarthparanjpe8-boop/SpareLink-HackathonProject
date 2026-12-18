"use client";

import * as React from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";

import { cn } from "@/lib/utils";

import { Button } from "./Button";

export interface ErrorFallbackProps {
  error: Error;
  reset: () => void;
  title?: string;
  description?: string;
  /** Hide the "Reload page" action for small isolated widgets. */
  showReload?: boolean;
  className?: string;
}

/**
 * Default recovery panel rendered by ErrorBoundary. Structured like a fault
 * report: what failed, what to do next, and a monospace diagnostic line.
 */
export function ErrorFallback({
  error,
  reset,
  title = "This section failed to render.",
  description = "The rest of the page is still usable. Try the section again; if it keeps failing, reload the page.",
  showReload = true,
  className,
}: ErrorFallbackProps) {
  return (
    <div
      role="alert"
      className={cn(
        "overflow-hidden rounded-md border border-danger-line bg-paper-raised",
        className,
      )}
    >
      <div className="flex items-start gap-4 p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-sm border border-danger-line bg-danger-soft text-danger"
        >
          <TriangleAlert size={19} strokeWidth={1.75} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="spec-label text-danger">Fault report · render error</p>
          <h3 className="mt-1 font-display text-2xl font-bold leading-tight text-ink">{title}</h3>
          <p className="mt-1.5 max-w-prose text-sm text-ink-muted">{description}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<RotateCcw size={13} aria-hidden="true" />}
              onClick={reset}
            >
              Try again
            </Button>
            {showReload ? (
              <Button size="sm" variant="ghost" onClick={() => window.location.reload()}>
                Reload page
              </Button>
            ) : null}
          </div>
        </div>
      </div>
      <div className="border-t border-line bg-paper px-5 py-3 sm:px-6">
        <p className="spec-label">Diagnostic</p>
        <p className="part-number mt-1 break-words text-xs leading-relaxed text-ink-secondary">
          {error.name}: {error.message || "No error message was provided."}
        </p>
      </div>
    </div>
  );
}

export type ErrorBoundaryFallback =
  | React.ReactNode
  | ((props: { error: Error; reset: () => void }) => React.ReactNode);

export interface ErrorBoundaryProps {
  children: React.ReactNode;
  /** Static node or render function. Defaults to <ErrorFallback />. */
  fallback?: ErrorBoundaryFallback;
  /** Called when the user recovers (Try again) — e.g. clear the crashing state. */
  onReset?: () => void;
  /** When any value changes while in the error state, the boundary resets itself. */
  resetKeys?: readonly unknown[];
  title?: string;
  description?: string;
  showReload?: boolean;
  className?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

function toError(value: unknown): Error {
  if (value instanceof Error) return value;
  return new Error(typeof value === "string" ? value : "Unknown render error");
}

function resetKeysChanged(previous: readonly unknown[] | undefined, next: readonly unknown[] | undefined): boolean {
  if (previous === next) return false;
  if (!previous || !next || previous.length !== next.length) return true;
  return previous.some((value, index) => !Object.is(value, next[index]));
}

/**
 * Catches uncaught render errors in its subtree (class component — React
 * still requires a class for error boundaries). Wrap the app shell, each
 * dashboard route outlet, and any risky isolated widget (charts, maps, chat).
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { hasError: true, error: toError(error) };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error("SpareLink ErrorBoundary caught an error:", error, info.componentStack);
  }

  componentDidUpdate(previousProps: ErrorBoundaryProps): void {
    if (this.state.hasError && resetKeysChanged(previousProps.resetKeys, this.props.resetKeys)) {
      this.reset();
    }
  }

  private reset = (): void => {
    this.props.onReset?.();
    this.setState({ hasError: false, error: null });
  };

  render(): React.ReactNode {
    const { hasError, error } = this.state;
    if (!hasError || !error) return this.props.children;

    const { fallback, title, description, showReload, className } = this.props;
    if (typeof fallback === "function") {
      return fallback({ error, reset: this.reset });
    }
    if (fallback !== undefined) return fallback;

    return (
      <ErrorFallback
        error={error}
        reset={this.reset}
        title={title}
        description={description}
        showReload={showReload}
        className={className}
      />
    );
  }
}
