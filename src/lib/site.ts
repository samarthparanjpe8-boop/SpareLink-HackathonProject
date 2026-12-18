import { cacheLife } from "next/cache";

/**
 * Current calendar year for static footer copy. Cached so Cache Components
 * prerendering never reads the clock as an uncached dynamic value.
 */
export async function getCopyrightYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
