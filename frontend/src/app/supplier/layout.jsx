import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute, RoleRoute } from "@/components/layout/ProtectedRoute";
/**
 * Guards every /supplier/* route: session required (ProtectedRoute) and the
 * signed-in user must be a supplier account (RoleRoute). Factories attempting a
 * /supplier/* URL are redirected to /factory/overview.
 */
export default function SupplierLayout({ children }) {
    return (<React.Suspense fallback={<div className="min-h-dvh bg-paper"/>}>
      <ProtectedRoute>
        <RoleRoute allow="supplier">
          <DashboardLayout>{children}</DashboardLayout>
        </RoleRoute>
      </ProtectedRoute>
    </React.Suspense>);
}
