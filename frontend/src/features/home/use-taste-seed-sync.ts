"use client";

import { useEffect } from "react";
import { saveOnboardingGenres } from "@/lib/api";
import { syncPendingWatchedFilms } from "@/lib/home-storage/sync-pending-watched-films";
import { TASTE_SEED_SAVED_EVENT } from "@/lib/home-storage/taste-seed-saved-event";
import { readTasteSeedGenres } from "./read-taste-seed-genres";
import { isTasteSeedSynced } from "@/features/home/taste-seed-sync-storage/is-taste-seed-synced";
import { markTasteSeedSynced } from "@/features/home/taste-seed-sync-storage/mark-taste-seed-synced";

/**
 * Carries what a visitor told CineRoll before they had an account (the genres
 * and films from the first-visit taste cards) into the account once they sign
 * in, on whichever page that happens. Also runs when the cards are saved while
 * already signed in.
 */
export function useTasteSeedSync(userId: string | undefined): void {
  useEffect(() => {
    if (!userId) return;
    const signedInUserId = userId;

    function sync(force: boolean) {
      void syncPendingWatchedFilms();
      if (!force && isTasteSeedSynced(signedInUserId)) return;
      const genres = readTasteSeedGenres();
      if (genres.length === 0) return;
      void saveOnboardingGenres(genres)
        .then(() => markTasteSeedSynced(signedInUserId))
        .catch(() => undefined);
    }

    const onSaved = () => sync(true);
    sync(false);
    window.addEventListener(TASTE_SEED_SAVED_EVENT, onSaved);
    return () => window.removeEventListener(TASTE_SEED_SAVED_EVENT, onSaved);
  }, [userId]);
}
