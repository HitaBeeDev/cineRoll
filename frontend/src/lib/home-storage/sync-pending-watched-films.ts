import { markFilmWatched } from "@/lib/api";
import { PENDING_WATCHED_STORAGE_KEY } from "./pending-watched-constants";

/**
 * Sends the films a visitor ticked as "seen" in the first-visit taste cards to
 * their account, then forgets them locally.
 *
 * Marked without a sentiment, which the API treats as "leave any rating alone",
 * so a film the person already rated keeps its rating. A film that is gone from
 * the catalogue (404) is dropped; anything else stays queued for the next try.
 */
export async function syncPendingWatchedFilms(): Promise<void> {
  const filmIds = readPendingFilmIds();
  if (filmIds.length === 0) return;

  const remaining: string[] = [];
  for (const filmId of filmIds) {
    try {
      await markFilmWatched(filmId, false);
    } catch (error) {
      if ((error as { status?: number }).status !== 404) remaining.push(filmId);
    }
  }

  writeRemaining(filmIds, remaining);
}

function readPendingFilmIds(): string[] {
  try {
    const raw = window.localStorage.getItem(PENDING_WATCHED_STORAGE_KEY) ?? "[]";
    const films = JSON.parse(raw) as { filmId?: unknown }[];
    return Array.isArray(films)
      ? films.flatMap((film) => (typeof film.filmId === "string" ? [film.filmId] : []))
      : [];
  } catch {
    return [];
  }
}

function writeRemaining(sent: string[], remaining: string[]): void {
  try {
    const raw = window.localStorage.getItem(PENDING_WATCHED_STORAGE_KEY) ?? "[]";
    const sentIds = new Set(sent.filter((id) => !remaining.includes(id)));
    // Re-read: films ticked while the requests ran must survive.
    const kept = (JSON.parse(raw) as { filmId?: unknown }[]).filter(
      (film) => typeof film.filmId === "string" && !sentIds.has(film.filmId),
    );
    if (kept.length === 0) window.localStorage.removeItem(PENDING_WATCHED_STORAGE_KEY);
    else window.localStorage.setItem(PENDING_WATCHED_STORAGE_KEY, JSON.stringify(kept));
  } catch {
    // Left queued; the next sign-in retries.
  }
}
