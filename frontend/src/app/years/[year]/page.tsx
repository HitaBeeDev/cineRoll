import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { AwardPageShell } from "@/features/awards/components/award-page-shell";
import { FilmGridSection } from "@/features/collections/components/film-grid-section";
import { describeFilmList } from "@/features/collections/describe-film-list";
import { fetchCollectionFilms } from "@/features/collections/fetch-collection-films";
import { MIN_COLLECTION_FILMS } from "@/features/collections/fetch-collection-sizes";
import { DECADES } from "@/features/decades/decades";
import { yearCeremonies } from "@/features/years/year-ceremonies";
import { pageYears, parseYear } from "@/features/years/years";
import { AUTOROLL_SEARCH_PARAM } from "@/lib/browse/filter-params/roll-search-param";
import { buildItemList } from "@/lib/seo/build-item-list";

type Props = { params: Promise<{ year: string }> };

// Rendered on first visit, then cached for a day — never at build time.
export const revalidate = 86400;
export function generateStaticParams() {
  return [];
}

const NAV_LINK =
  "rounded-md border border-edge px-4 py-2 text-sm text-fg-dim transition-colors hover:border-edge-hover hover:text-fg-hi";
const INLINE_LINK = "text-fg-hi underline underline-offset-4 hover:text-accent";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const year = parseYear((await params).year);
  if (year === null) return {};
  return {
    title: `Best Movies of ${year}: Award Winners and Nominees`,
    description: `The best films released in ${year}, ranked by wins at the Oscars, Golden Globes, Cannes and the Berlinale — with every award-winning ${year} movie in one list.`,
    alternates: { canonical: `/years/${year}` },
  };
}

export default async function YearPage({ params }: Props) {
  const year = parseYear((await params).year);
  if (year === null) notFound();

  const [{ films, total }, ceremonies] = await Promise.all([
    fetchCollectionFilms({ yearMin: String(year), yearMax: String(year) }, "wins"),
    yearCeremonies(year),
  ]);
  if (total < MIN_COLLECTION_FILMS) notFound();

  const years = pageYears();
  const prev = years.includes(year - 1) ? year - 1 : null;
  const next = years.includes(year + 1) ? year + 1 : null;
  const decade = Math.floor(year / 10) * 10;
  const rollHref = `/browse?${new URLSearchParams({
    yearMin: String(year),
    yearMax: String(year),
    [AUTOROLL_SEARCH_PARAM]: "1",
  })}`;

  return (
    <AwardPageShell
      crumbs={[
        { label: "Decades", href: "/decades" },
        ...(DECADES.includes(decade) ? [{ label: `${decade}s`, href: `/decades/${decade}s` }] : []),
        { label: String(year), href: `/years/${year}` },
      ]}
      title={`The Best Movies of ${year}`}
      roll={{ href: rollHref, label: `Roll a random ${year} film` }}
      related={[
        ...ceremonies.map((ceremony) => ({ href: ceremony.href, label: `${ceremony.label} winners` })),
        ...(DECADES.includes(decade) ? [{ href: `/decades/${decade}s`, label: `Best films of the ${decade}s` }] : []),
      ]}
      intro={
        <>
          <p>
            {total.toLocaleString("en-US")} films released in {year} won or were nominated at the
            Oscars, the Golden Globes, Cannes or the Berlinale.{" "}
            {total > films.length
              ? `Here are the ${films.length} that won the most, ranked by total wins.`
              : "Here they all are, ranked by total wins."}
          </p>
          <p>{describeFilmList(films, total).join(" ")}</p>
          {ceremonies.length > 0 && (
            <p>
              {year}&apos;s films were honoured at the{" "}
              {ceremonies.map((ceremony, index) => (
                <span key={ceremony.href}>
                  {index > 0 && (index === ceremonies.length - 1 ? " and " : ", ")}
                  <Link href={ceremony.href} prefetch={false} className={INLINE_LINK}>
                    {ceremony.label}
                  </Link>
                </span>
              ))}
              . The Oscars and Golden Globes honour each year&apos;s films at the following
              year&apos;s ceremony; Cannes and the Berlinale premiere them at the festival.
            </p>
          )}
        </>
      }
    >
      <JsonLd data={buildItemList(`The best movies of ${year}`, `/years/${year}`, films)} />
      <FilmGridSection title={`Most awarded films of ${year}`} films={films} />
      <nav aria-label="Other years" className="flex flex-wrap justify-between gap-3">
        {prev ? (
          <Link href={`/years/${prev}`} prefetch={false} className={NAV_LINK}>
            ← Best movies of {prev}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/years/${next}`} prefetch={false} className={NAV_LINK}>
            Best movies of {next} →
          </Link>
        )}
      </nav>
    </AwardPageShell>
  );
}
