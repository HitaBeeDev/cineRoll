import { track } from "@vercel/analytics/server";

/**
 * The last step of the sign-up funnel, recorded on the server where the account
 * is actually written — a client event could be lost to the redirect that
 * follows sign-up.
 */
export async function trackAccountCreated(method: "email" | "google"): Promise<void> {
  try {
    await track("Account Created", { method });
  } catch {
    // Analytics must never fail a sign-up.
  }
}
