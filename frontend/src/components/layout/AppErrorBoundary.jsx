"use client";
import * as React from "react";
import { usePathname } from "next/navigation";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
function PathnameErrorBoundary({ children }) {
    const pathname = usePathname();
    return (<ErrorBoundary resetKeys={[pathname]} title="This page hit an unexpected error." description="Try rendering the page again. If it keeps failing, reload the page." className="m-4 sm:m-6">
      {children}
    </ErrorBoundary>);
}
/**
 * Top-level render-error boundary (section 2.4). Resets automatically when the
 * route changes so a crash on one page never traps the whole app.
 */
export function AppErrorBoundary({ children }) {
    return (<React.Suspense fallback={<ErrorBoundary title="This page hit an unexpected error." description="Try rendering the page again. If it keeps failing, reload the page." className="m-4 sm:m-6">
          {children}
        </ErrorBoundary>}>
      <PathnameErrorBoundary>{children}</PathnameErrorBoundary>
    </React.Suspense>);
}
