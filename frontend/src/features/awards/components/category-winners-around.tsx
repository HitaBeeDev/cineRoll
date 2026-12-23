import Link from "next/link";
import type { AwardCategoryPayload } from "../award-types";

const AROUND = 4;

/**
 * The winners of the same prize in the years either side of this one: context
 * a single year cannot give ("who won the year before?"), and a path onward for
 * the visitor who came for one year.
 */
export function CategoryWinnersAround({ category, year }: { category: AwardCategoryPayload; year: number }) {
  const base = `/awards/${category.body}/${category.slug}`;
  // Newest first in the payload; keep that order.
  const rows = category.years
    .filter((entry) => entry.year !== year && Math.abs(entry.year - year) <= AROUND)
    .map((entry) => ({ ...entry, winners: entry.entries.filter((e) => e.won) }))
    .filter((entry) => entry.winners.length > 0);
  if (rows.length === 0) return null;

  return (
    <section aria-labelledby="winners-around" className="space-y-4">
      <h2
        id="winners-around"
        className="font-[family-name:var(--font-geist-mono)] text-[11px] font-semibold uppercase tracking-[0.22em] text-accent"
      >
        {category.name} winners around {year}
      </h2>
      <ul className="divide-y divide-white/5">
        {rows.map((row) => (
          <li key={row.year} className="flex gap-4 py-2.5 text-sm">
            <span className="w-12 shrink-0 font-[family-name:var(--font-geist-mono)] text-fg-muted">
              {row.hasPage ? (
                <Link href={`${base}/${row.year}`} prefetch={false} className="hover:text-fg-hi hover:underline">
                  {row.year}
                </Link>
              ) : (
                row.year
              )}
            </span>
            <span className="min-w-0 text-fg-dim">
              {row.winners.map((winner, index) => (
                <span key={`${winner.film.slug}-${index}`}>
                  {index > 0 && " · "}
                  {winner.nominee && winner.nominee !== winner.film.title && `${winner.nominee}, `}
                  <Link href={`/film/${winner.film.slug}`} prefetch={false} className="text-fg-hi hover:text-accent hover:underline">
                    {winner.film.title}
                  </Link>
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <Link href={base} prefetch={false} className="inline-block text-sm text-accent underline-offset-4 hover:underline">
        Every {category.name} winner →
      </Link>
    </section>
  );
}
