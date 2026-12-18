"use client";

import * as React from "react";

import { AuthProvider } from "./AuthProvider";
import { IndustryProvider } from "./IndustryProvider";
import { NotificationProvider } from "./NotificationProvider";

/**
 * Client-side application state: auth session, industry catalogue/selection
 * and notifications. Mounted once in the root layout, inside ToastProvider.
 */
export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <IndustryProvider>
        <NotificationProvider>{children}</NotificationProvider>
      </IndustryProvider>
    </AuthProvider>
  );
}
