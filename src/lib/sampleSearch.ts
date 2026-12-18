/**
 * Client-side lookup over the landing-page sample listings (not the live
 * catalogue). Matching tolerates spacing and punctuation so "6205 2rs",
 * "6205-2RS" and "62052rs" all reach the same sample record.
 */

import { DEFAULT_SAMPLE_KEY, SAMPLE_LISTINGS, type SampleListing } from "@/constants/sampleParts";

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function compact(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function haystackFor(listing: SampleListing): { text: string; compact: string } {
  const parts = [
    listing.partNumber,
    listing.name,
    listing.manufacturer,
    listing.componentCategory,
    listing.description,
    ...listing.keywords,
    ...listing.specs.map((spec) => `${spec.label} ${spec.value}`),
  ];
  const text = normalizeText(parts.join(" "));
  return { text, compact: compact(text) };
}

function scoreListing(listing: SampleListing, query: string): number {
  const tokens = query.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 0;
  const { text, compact: compactHaystack } = haystackFor(listing);
  const compactQuery = compact(query);
  const compactPartNumber = compact(listing.partNumber);

  let score = 0;
  for (const token of tokens) {
    const compactToken = compact(token);
    const textHit = text.includes(token);
    const compactHit = compactToken.length > 0 && compactHaystack.includes(compactToken);
    if (!textHit && !compactHit) return 0;
    if (textHit) score += 2;
    if (compactHit) score += 1;
  }

  if (compactQuery === compactPartNumber) score += 20;
  else if (compactPartNumber.startsWith(compactQuery)) score += 10;
  else if (compactPartNumber.includes(compactQuery)) score += 6;

  const normalizedName = normalizeText(listing.name);
  if (normalizedName.includes(query)) score += 4;

  for (const keyword of listing.keywords) {
    if (normalizeText(keyword) === query) score += 5;
  }
  return score;
}

export interface SampleMatchResult {
  matches: SampleListing[];
  /**
   * True when the query had no hit inside the selected industry and the
   * results were widened to every sample listing instead.
   */
  relaxed: boolean;
}

/** Sample listings belonging to one industry slug (or all when none given). */
export function sampleListingsForIndustry(industrySlug?: string | null): SampleListing[] {
  if (!industrySlug) return [...SAMPLE_LISTINGS];
  return SAMPLE_LISTINGS.filter((listing) => listing.industrySlugs.includes(industrySlug));
}

/** Ranked sample matches for a free-text query, optionally scoped to an industry. */
export function matchSampleListings(query: string, industrySlug?: string | null): SampleMatchResult {
  const normalized = normalizeText(query);
  if (!normalized) {
    return { matches: sampleListingsForIndustry(industrySlug), relaxed: false };
  }

  const rank = (listings: readonly SampleListing[]): SampleListing[] =>
    listings
      .map((listing) => ({ listing, score: scoreListing(listing, normalized) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score || a.listing.partNumber.localeCompare(b.listing.partNumber))
      .map((entry) => entry.listing);

  if (industrySlug) {
    const scoped = rank(sampleListingsForIndustry(industrySlug));
    if (scoped.length > 0) return { matches: scoped, relaxed: false };
    const global = rank(SAMPLE_LISTINGS);
    return { matches: global, relaxed: global.length > 0 };
  }

  return { matches: rank(SAMPLE_LISTINGS), relaxed: false };
}

export function defaultSampleListing(industrySlug?: string | null): SampleListing | null {
  if (industrySlug) {
    const scoped = sampleListingsForIndustry(industrySlug);
    if (scoped.length > 0) return scoped[0];
    return null;
  }
  return SAMPLE_LISTINGS.find((listing) => listing.key === DEFAULT_SAMPLE_KEY) ?? SAMPLE_LISTINGS[0] ?? null;
}
