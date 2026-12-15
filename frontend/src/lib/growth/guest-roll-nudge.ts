/**
 * When to invite a guest to create an account: after a few rolls, the moment
 * they have seen what CineRoll does. Rolls come from several surfaces (home,
 * browse, tool pages), so each announces itself with a window event and one
 * listener (`GuestSignupNudge`) decides.
 */
export const GUEST_ROLL_EVENT = "cineroll:guest-roll";

const ROLL_COUNT_KEY = "cineroll_guest_roll_count";
const SNOOZE_UNTIL_KEY = "cineroll_signup_nudge_snooze_until";

/** Rolls before the first invitation. */
export const ROLLS_BEFORE_NUDGE = 3;
/** How long "Not now" holds before the next invitation. */
export const NUDGE_SNOOZE_DAYS = 7;

export function announceRoll(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(GUEST_ROLL_EVENT));
}

/** Counts this roll and says whether it earns an invitation. */
export function recordGuestRoll(now = Date.now()): boolean {
  try {
    const count = Number(window.localStorage.getItem(ROLL_COUNT_KEY) ?? "0") + 1;
    window.localStorage.setItem(ROLL_COUNT_KEY, String(count));

    const snoozeUntil = Number(window.localStorage.getItem(SNOOZE_UNTIL_KEY) ?? "0");
    return count >= ROLLS_BEFORE_NUDGE && now >= snoozeUntil;
  } catch {
    return false;
  }
}

export function snoozeNudge(now = Date.now()): void {
  try {
    const until = now + NUDGE_SNOOZE_DAYS * 24 * 60 * 60 * 1000;
    window.localStorage.setItem(SNOOZE_UNTIL_KEY, String(until));
  } catch {
    // Without storage the invitation simply comes back next roll.
  }
}
