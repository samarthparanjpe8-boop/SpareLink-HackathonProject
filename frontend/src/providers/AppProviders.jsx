"use client";
import * as React from "react";
import { AuthProvider } from "./AuthProvider";
import { IndustryProvider } from "./IndustryProvider";
import { NotificationProvider } from "./NotificationProvider";
import { ThemeProvider } from "./ThemeProvider";

/**
 * Client-side application state: theme, auth session, industry catalogue/selection
 * and notifications. Mounted once in the root layout, inside ToastProvider.
 */
export function AppProviders({ children }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <IndustryProvider>
          <NotificationProvider>{children}</NotificationProvider>
        </IndustryProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
