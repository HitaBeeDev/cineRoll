/**
 * Release years with a page. 1927 is the first year with enough films (1925 has
 * one, 1926 none); every year since has at least a dozen.
 */
export const FIRST_YEAR = 1927;

/** Every year with a page, oldest first: through the current year. */
export function pageYears(now = new Date()): number[] {
  const last = now.getFullYear();
  return Array.from({ length: last - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);
}

/** "1994" → 1994, for a year that can have a page; null for anything else. */
export function parseYear(segment: string): number | null {
  if (!/^\d{4}$/.test(segment)) return null;
  const year = Number(segment);
  return pageYears().includes(year) ? year : null;
}
