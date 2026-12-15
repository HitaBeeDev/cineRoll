import { SITE_URL } from "@/lib/site-url";

const SITE_HOST = new URL(SITE_URL).host;

/**
 * The line a shared roll travels with. Says what CineRoll did for the sharer,
 * which is what makes the recipient curious enough to try it, where the plot
 * alone reads as a plain film link.
 */
export function rollShareCaption(film: {
  title: string;
  year?: number | null | undefined;
  releaseYear?: number | null | undefined;
}): string {
  const year = film.year ?? film.releaseYear;
  return `CineRoll picked ${film.title}${year ? ` (${year})` : ""} for me tonight. Roll your own at ${SITE_HOST}`;
}
