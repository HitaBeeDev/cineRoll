import { awardRollLink } from "@/features/awards/award-roll-link";
import { fitDescription } from "@/lib/seo/fit-description";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { buildItemList } from "@/lib/seo/build-item-list";
import type { AwardCategoryPayload, AwardCategoryYearPayload } from "@/features/awards/award-types";
import { AwardWinnerSpotlight } from "@/features/awards/components/award-winner-spotlight";
import { CategoryWinnersAround } from "@/features/awards/components/category-winners-around";
import { fetchFilm } from "@/features/film-detail/film-repository/fetch-film";
import { parseYear } from "@/features/years/years";
import { AwardEntryList } from "@/features/awards/components/award-entry-list";
import { AwardPageShell } from "@/features/awards/components/award-page-shell";
import { AwardYearNav } from "@/features/awards/components/award-year-nav";
import { fetchAward } from "@/features/awards/fetch-award";
import { findAwardBody } from "@/features/awards/find-award-body";
import { shortCategoryName } from "@/features/awards/short-category-name";
import { uniqueFilms } from "@/features/awards/unique-films";
import { fitTitle } from "@/lib/seo/fit-title";

type Props = { params: Promise<{ body: string; segment: string; year: string }> };

// Rendered on first visit, then cached for a week.
export const revalidate = 604800;
export function generateStaticParams() {
  return [];
}

async function load(params: Props["params"]) {
  const { body, segment, year } = await params;
  if (!findAwardBody(body) || !/^\d{4}$/.test(year)) return null;
  return fetchAward<AwardCategoryYearPayload>(`${body}/categories/${segment}/${year}`);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(params);
  if (!data) return {};
  const winner = data.entries.find((entry) => entry.won);
  return {
    title: fitTitle(
      `${data.year} ${data.shortName} ${data.name}: Winner and Nominees`,
      `${data.year} ${data.shortName} ${shortCategoryName(data.name)} Winner`,
      `${data.year} ${shortCategoryName(data.name)}`,
    ),
    description: fitDescription(`${winner ? `${winner.film.title} won the ${data.year} ${data.shortName} ${data.name}. ` : ""}See all ${data.entries.length} nominees.`),
    alternates: { canonical: `/awards/${data.body}/${data.slug}/${data.year}` },
  };
}

export default async function AwardCategoryYearPage({ params }: Props) {
  const data = await load(params);
  if (!data) notFound();

  const awardBody = findAwardBody(data.body)!;
  const winners = data.entries.filter((entry) => entry.won);
  const others = [...new Set(data.entries.filter((entry) => !entry.won).map((entry) => entry.film.title))];
  const base = `/awards/${data.body}/${data.slug}`;
  // One winner gets the spotlight; a tie (rare) keeps the plain list.
  const [winnerFilm, category] = await Promise.all([
    winners.length === 1 ? fetchFilm(winners[0]!.film.slug) : Promise.resolve(null),
    fetchAward<AwardCategoryPayload>(`${data.body}/categories/${data.slug}`),
  ]);
  const releaseYear = winnerFilm?.year ?? winners[0]?.film.year ?? null;
  const releaseYearPage = releaseYear !== null && parseYear(String(releaseYear)) !== null ? releaseYear : null;

  return (
    <AwardPageShell
      crumbs={[
        { label: "Awards", href: "/awards" },
        { label: awardBody.shortName, href: `/awards/${data.body}` },
        { label: data.name, href: base },
        { label: String(data.year), href: `${base}/${data.year}` },
      ]}
      title={`${data.year} ${data.shortName} — ${data.name}`}
      roll={awardRollLink(data.body, `Roll one of these ${data.year} nominees`, { category: data.name, year: data.year })}
      related={[
        { href: base, label: `Every ${data.name} winner and nominee` },
        { href: `/awards/${data.body}/${data.year}`, label: `All ${data.year} ${data.shortName} categories` },
        ...(releaseYearPage ? [{ href: `/years/${releaseYearPage}`, label: `Best movies of ${releaseYearPage}` }] : []),
      ]}
      intro={
        <p>
          {winners.length > 0
            ? `${winners.map((w) => w.film.title).join(" and ")} won ${data.name} at the ${data.year} ${data.shortName}. `
            : ""}
          All {data.entries.length} nominees are listed below, winner first.
          {others.length > 0 &&
            ` The other nominees were ${others.length > 1 ? `${others.slice(0, -1).join(", ")} and ${others.at(-1)}` : others[0]}.`}{" "}
          Each film links to its complete award history.
          {data.prev || data.next
            ? ` The links below go to the ${[data.prev, data.next].filter(Boolean).join(" and ")} ${data.name} ${data.prev && data.next ? "races" : "race"}.`
            : ""}
        </p>
      }
    >
      <JsonLd
        data={buildItemList(`${data.year} ${data.shortName} ${data.name} nominees`, `${base}/${data.year}`, uniqueFilms(data.entries))}
      />
      {winnerFilm && (
        <AwardWinnerSpotlight
          film={winnerFilm}
          nominee={winners[0]!.nominee}
          prize={`${data.name} at the ${data.year} ${data.shortName}`}
        />
      )}
      <AwardEntryList entries={data.entries} category={data.name} />
      {category && <CategoryWinnersAround category={category} year={data.year} />}
      <AwardYearNav basePath={base} label={data.name} prev={data.prev} next={data.next} />
    </AwardPageShell>
  );
}
