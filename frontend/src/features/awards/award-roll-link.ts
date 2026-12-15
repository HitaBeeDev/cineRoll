import type { AwardBodyFilter } from "@cineroll/types";
import { AUTOROLL_SEARCH_PARAM } from "@/lib/browse/filter-params/roll-search-param";

/** Award-hub slug → the browse filter value for the same ceremony. */
const BROWSE_BODY: Record<string, AwardBodyFilter> = {
  oscars: "oscar",
  "golden-globes": "goldenglobe",
  cannes: "cannes",
  berlinale: "berlin",
};

export type AwardRollLink = { href: string; label: string };

/**
 * "Roll a random …" for an award page: browse, narrowed to what the page lists,
 * drawing one film on arrival. The next step for a visitor who came from search
 * for one list and would otherwise leave from it.
 */
export function awardRollLink(
  bodySlug: string,
  label: string,
  scope: { category?: string; year?: number; genre?: string } = {},
): AwardRollLink | undefined {
  const awardBody = BROWSE_BODY[bodySlug];
  if (!awardBody) return undefined;

  const params = new URLSearchParams({ awardBody });
  if (scope.category) params.set("category", scope.category);
  if (scope.genre) params.set("genre", scope.genre);
  if (scope.year) {
    params.set("awardYearMin", String(scope.year));
    params.set("awardYearMax", String(scope.year));
  }
  params.set(AUTOROLL_SEARCH_PARAM, "1");

  return { href: `/browse?${params.toString()}`, label };
}
