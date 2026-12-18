"use client";

import * as React from "react";

import { ACTIVE_INDUSTRY_STORAGE_KEY } from "@/constants/app";
import { allDemoIndustries } from "@/lib/demoAuth";
import { getErrorMessage, isAbortError } from "@/lib/errors";
import * as industryService from "@/services/industry.service";
import type { Industry } from "@/types";

import { useAuth } from "./AuthProvider";

/** Stored sentinel for the explicit "All My Industries" choice (`null` in state). */
const ALL_VALUE = "all";

interface CatalogState {
  phase: "idle" | "ready" | "error";
  items: Industry[];
  error: string | null;
}

export interface IndustryContextValue {
  /** Every active industry vertical (GET /industries, or the canonical seeds in demo mode). */
  industries: Industry[];
  isCatalogLoading: boolean;
  catalogError: string | null;
  refreshIndustries: () => void;
  /** Industries linked to the signed-in user (factory industries or supplier industriesServed). */
  scopedIndustries: Industry[];
  /** Selected industry id, or null for "All My Industries". */
  activeIndustryId: string | null;
  activeIndustry: Industry | null;
  /** Label for the unfiltered option, adapted to the role. */
  allIndustriesLabel: string;
  setActiveIndustryId: (id: string | null) => void;
}

const IndustryContext = React.createContext<IndustryContextValue | null>(null);

/**
 * Industry context (section 3.1).
 *
 * Holds the industry catalogue and the user's active industry. The selection
 * defaults to the user's primary industry, can be switched to any industry on
 * their profile or to "All My Industries" (null), and persists across reloads
 * under `sparelink_active_industry`. Selections that do not belong to the
 * signed-in user fall back to their primary industry.
 */
export function IndustryProvider({ children }: { children: React.ReactNode }) {
  const { role, factoryProfile, supplierProfile, isDemo } = useAuth();

  const scopedIndustries = React.useMemo<Industry[]>(() => {
    if (role === "factory") {
      return Array.isArray(factoryProfile?.industries) ? factoryProfile.industries : [];
    }
    if (role === "supplier") {
      return Array.isArray(supplierProfile?.industriesServed) ? supplierProfile.industriesServed : [];
    }
    return [];
  }, [factoryProfile, role, supplierProfile]);

  const allIndustriesLabel = role === "supplier" ? "All Industries Served" : "All My Industries";

  /* Catalogue fetch — public endpoint, independent of authentication. */
  const [catalog, setCatalog] = React.useState<CatalogState>({ phase: "idle", items: [], error: null });
  const [reloadKey, setReloadKey] = React.useState(0);

  React.useEffect(() => {
    if (isDemo) return;
    const controller = new AbortController();
    let cancelled = false;

    const load = async () => {
      try {
        const items = await industryService.listIndustries({}, { signal: controller.signal });
        if (cancelled) return;
        setCatalog({ phase: "ready", items: Array.isArray(items) ? items : [], error: null });
      } catch (error) {
        if (cancelled || isAbortError(error)) return;
        setCatalog((previous) => ({
          phase: "error",
          items: previous.items,
          error: getErrorMessage(error, "Could not load the industry catalogue."),
        }));
      }
    };

    void load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isDemo, reloadKey]);

  const demoIndustries = React.useMemo<Industry[]>(() => (isDemo ? allDemoIndustries() : []), [isDemo]);
  const industries = isDemo ? demoIndustries : catalog.items;
  const isCatalogLoading = !isDemo && catalog.phase === "idle";
  const catalogError = isDemo ? null : catalog.error;

  const refreshIndustries = React.useCallback(() => {
    if (isDemo) return;
    setCatalog((previous) => ({ ...previous, phase: "idle", error: null }));
    setReloadKey((key) => key + 1);
  }, [isDemo]);

  /* Explicit selection persisted under sparelink_active_industry. */
  const [choice, setChoice] = React.useState<string | null>(null);
  const [choiceHydrated, setChoiceHydrated] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      let stored: string | null = null;
      try {
        stored = window.localStorage.getItem(ACTIVE_INDUSTRY_STORAGE_KEY);
      } catch {
        stored = null;
      }
      setChoice(stored && stored.length > 0 ? stored : null);
      setChoiceHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const scopeIds = React.useMemo(
    () => new Set(scopedIndustries.map((industry) => industry._id)),
    [scopedIndustries],
  );
  const primaryIndustryId = scopedIndustries[0]?._id ?? null;

  let activeIndustryId: string | null;
  if (!choiceHydrated) {
    activeIndustryId = primaryIndustryId;
  } else if (choice === ALL_VALUE) {
    activeIndustryId = null;
  } else if (choice && scopeIds.has(choice)) {
    activeIndustryId = choice;
  } else {
    activeIndustryId = primaryIndustryId;
  }

  const activeIndustry = React.useMemo<Industry | null>(() => {
    if (!activeIndustryId) return null;
    return (
      scopedIndustries.find((industry) => industry._id === activeIndustryId) ??
      industries.find((industry) => industry._id === activeIndustryId) ??
      null
    );
  }, [activeIndustryId, industries, scopedIndustries]);

  const setActiveIndustryId = React.useCallback((id: string | null) => {
    const next = id ?? ALL_VALUE;
    setChoice(next);
    setChoiceHydrated(true);
    try {
      window.localStorage.setItem(ACTIVE_INDUSTRY_STORAGE_KEY, next);
    } catch {
      // Storage may be unavailable in private modes; the in-memory choice still applies.
    }
  }, []);

  const value = React.useMemo<IndustryContextValue>(
    () => ({
      industries,
      isCatalogLoading,
      catalogError,
      refreshIndustries,
      scopedIndustries,
      activeIndustryId,
      activeIndustry,
      allIndustriesLabel,
      setActiveIndustryId,
    }),
    [
      industries,
      isCatalogLoading,
      catalogError,
      refreshIndustries,
      scopedIndustries,
      activeIndustryId,
      activeIndustry,
      allIndustriesLabel,
      setActiveIndustryId,
    ],
  );

  return <IndustryContext.Provider value={value}>{children}</IndustryContext.Provider>;
}

export function useIndustry(): IndustryContextValue {
  const context = React.useContext(IndustryContext);
  if (!context) {
    throw new Error("useIndustry must be used inside <IndustryProvider> (mounted by AppProviders in src/app/layout.tsx).");
  }
  return context;
}
