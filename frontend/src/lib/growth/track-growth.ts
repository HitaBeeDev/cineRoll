import { track } from "@vercel/analytics";

/**
 * Sign-up funnel steps, sent to Vercel Web Analytics as custom events so they
 * sit beside the visitor numbers in the same dashboard.
 *
 * They go to Vercel rather than the Event table on purpose: Vercel's analytics
 * is cookieless and already counts every visitor, so the funnel can be read
 * against the same denominator. The server-side "Account Created" step lives in
 * `track-account-created.ts`.
 */
export type GrowthEvent =
  | "Signup Prompt Shown"
  | "Signup Prompt Clicked"
  | "Signup Prompt Dismissed"
  | "Signup Started";

export function trackGrowth(
  name: GrowthEvent,
  properties?: Record<string, string | number | boolean | null>,
): void {
  try {
    track(name, properties);
  } catch {
    // Analytics must never block the product experience.
  }
}
