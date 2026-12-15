import { AWARD_BODIES } from "@/features/awards/award-bodies";
import type { AwardBodyPayload } from "@/features/awards/award-types";
import { fetchAward } from "@/features/awards/fetch-award";

export type YearCeremony = { href: string; label: string };

/**
 * The Oscars and Golden Globes honour a year's films at the next year's
 * ceremony; Cannes and the Berlinale premiere them at the festival itself.
 */
const CEREMONY_OFFSET: Record<string, number> = {
  oscars: 1,
  "golden-globes": 1,
  cannes: 0,
  berlinale: 0,
};

/**
 * The ceremonies that honoured films released in `year`, linked to their award
 * pages. Only ceremonies with a page are listed, so no link 404s.
 */
export async function yearCeremonies(year: number): Promise<YearCeremony[]> {
  const bodies = await Promise.all(
    AWARD_BODIES.map(async (body) => ({ body, data: await fetchAward<AwardBodyPayload>(body.slug) })),
  );

  return bodies.flatMap(({ body, data }) => {
    const ceremonyYear = year + (CEREMONY_OFFSET[body.slug] ?? 0);
    const hasPage = data?.years.some((entry) => entry.year === ceremonyYear);
    return hasPage
      ? [{ href: `/awards/${body.slug}/${ceremonyYear}`, label: `${ceremonyYear} ${body.shortName}` }]
      : [];
  });
}
