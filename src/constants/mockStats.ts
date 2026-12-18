import type { PlatformStats } from "@/types";

/**
 * Landing-page platform statistics (section 5.1, item 12) served from mock
 * data for this build, as requested in Phase 3.
 *
 * The shape matches `GET /api/v1/industries/stats` (`PlatformStats`) so the
 * landing band can switch to the live endpoint without touching the UI. The
 * band renders a visible "Mock data" label so these counts are never mistaken
 * for live platform totals.
 */
export const MOCK_PLATFORM_STATS: PlatformStats = {
  totalIndustries: 10,
  totalSuppliers: 486,
  verifiedSuppliers: 312,
  totalActiveParts: 12_480,
  totalConfirmedTransactions: 3_940,
  totalCities: 64,
  totalFactories: 928,
};

/** Short provenance note rendered beside the mock statistics. */
export const MOCK_STATS_NOTE =
  "Illustrative counts for this build. A live deployment reads totals from the platform statistics endpoint.";
