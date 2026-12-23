import Image from "next/image";
import Link from "next/link";
import type { Film } from "@cineroll/types";
import { filmAwardAnswer } from "@/features/film-detail/film-award-answer";
import { posterAlt } from "@/lib/format/poster-alt";

/**
 * The winning film of a category-year page, with enough about it to answer the
 * search that brought the visitor here: what it is, who made it, how it rates,
 * and what else it won. The nominee list alone names the film and stops there.
 */
export function AwardWinnerSpotlight({
  film,
  nominee,
  prize,
}: {
  film: Film;
  /** The person honoured, when the prize is for a person ("Kathy Bates"). */
  nominee: string | null;
  /** "Actress in a Leading Role at the 1991 Oscars". */
  prize: string;
}) {
  const facts = [
    film.year,
    film.director ? `Directed by ${film.director}` : null,
    film.runtime ? `${film.runtime} min` : null,
    film.imdbRating ? `IMDb ${film.imdbRating.toFixed(1)}` : null,
  ].filter(Boolean);
  const awards = filmAwardAnswer(film, film.title);
  const person = nominee && nominee !== film.title ? nominee : null;

  return (
    <section
      aria-labelledby="winner-spotlight"
      className="flex flex-col gap-5 rounded-2xl border border-gold/25 bg-ink-900/60 p-5 sm:flex-row sm:p-6"
    >
      {film.posterUrl && (
        <Image
          src={film.posterUrl}
          alt={posterAlt(film, "winner")}
          width={140}
          height={210}
          className="h-[180px] w-[120px] shrink-0 rounded-lg object-cover sm:h-[210px] sm:w-[140px]"
        />
      )}
      <div className="min-w-0 flex-1">
        <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.2em] text-gold">
          The winner
        </p>
        <h2 id="winner-spotlight" className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-fg-hi sm:text-3xl">
          <Link href={`/film/${film.slug}`} prefetch={false} className="hover:text-accent">
            {person ? `${person}, ${film.title}` : film.title}
          </Link>
        </h2>
        <p className="mt-1 font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.16em] text-fg-muted">
          {facts.join(" · ")}
        </p>
        <p className="mt-3 text-sm leading-6 text-[#b4b4c4]">
          {person ? `${person} won ${prize} for ${film.title}.` : `${film.title} won ${prize}.`}{" "}
          {awards}
        </p>
        {film.plot && <p className="mt-3 line-clamp-4 text-sm leading-6 text-fg-dim">{film.plot}</p>}
        <Link
          href={`/film/${film.slug}`}
          prefetch={false}
          className="mt-4 inline-block text-sm font-medium text-accent underline-offset-4 hover:underline"
        >
          Full award history, cast and where to watch →
        </Link>
      </div>
    </section>
  );
}
