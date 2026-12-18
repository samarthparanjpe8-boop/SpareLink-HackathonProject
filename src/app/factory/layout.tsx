import * as React from "react";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute, RoleRoute } from "@/components/layout/ProtectedRoute";

/**
 * Guards every /factory/* route: session required (ProtectedRoute) and the
 * signed-in user must be a factory account (RoleRoute). Suppliers attempting a
 * /factory/* URL are redirected to /supplier/overview.
 */
export default function FactoryLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <RoleRoute allow="factory">
        <DashboardLayout>{children}</DashboardLayout>
      </RoleRoute>
    </ProtectedRoute>
  );
}
