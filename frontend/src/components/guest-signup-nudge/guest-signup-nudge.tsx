"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { X } from "lucide-react";
import { AuthDialog } from "@/components/auth/auth-dialog";
import { GUEST_ROLL_EVENT, recordGuestRoll, snoozeNudge } from "@/lib/growth/guest-roll-nudge";
import { trackGrowth } from "@/lib/growth/track-growth";

// Long enough to look at the film the roll landed on before anything else asks
// for attention.
const SHOW_DELAY_MS = 2500;
const SOURCE = "roll_nudge";

/**
 * A small, dismissible invitation to create an account, shown to guests after a
 * few rolls. Mounted once for the whole site; rolls announce themselves with
 * `announceRoll()`, so every roll surface feeds the same count.
 */
export function GuestSignupNudge() {
  const { status } = useSession();
  const [visible, setVisible] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  // Read when the form opens, so the roll on show (?roll=…) survives sign-up.
  const [callbackUrl, setCallbackUrl] = useState("/");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (status !== "unauthenticated") return;

    function onRoll() {
      if (!recordGuestRoll()) return;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        setVisible((wasVisible) => {
          if (!wasVisible) trackGrowth("Signup Prompt Shown", { source: SOURCE, path: window.location.pathname });
          return true;
        });
      }, SHOW_DELAY_MS);
    }

    window.addEventListener(GUEST_ROLL_EVENT, onRoll);
    return () => {
      window.removeEventListener(GUEST_ROLL_EVENT, onRoll);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [status]);

  if (status !== "unauthenticated") return null;

  function dismiss() {
    snoozeNudge();
    setVisible(false);
    trackGrowth("Signup Prompt Dismissed", { source: SOURCE });
  }

  function openSignup() {
    // Snoozed too: someone who opens the form and closes it has answered.
    snoozeNudge();
    setVisible(false);
    setCallbackUrl(`${window.location.pathname}${window.location.search}`);
    setDialogOpen(true);
    trackGrowth("Signup Prompt Clicked", { source: SOURCE });
  }

  return (
    <>
      {visible && (
        <aside
          role="complementary"
          aria-labelledby="guest-signup-nudge-title"
          className="fixed inset-x-3 bottom-3 z-50 rounded-2xl border border-white/10 bg-[#0d0d16]/95 p-4 shadow-[0_24px_90px_rgba(0,0,0,0.5)] backdrop-blur sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[360px] sm:p-5"
        >
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss"
            className="absolute right-3 top-3 rounded-md p-1 text-fg-muted transition-colors hover:text-fg-hi"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
          <h2
            id="guest-signup-nudge-title"
            className="pr-6 font-[family-name:var(--font-display)] text-lg font-bold leading-snug text-fg-hi"
          >
            Like what you&apos;re rolling?
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-[#b4b4c4]">
            Create a free account to save films to your watchlist, mark what you&apos;ve seen, and get
            rolls tuned to your taste on any device.
          </p>
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={openSignup}
              className="h-10 rounded-lg bg-accent px-4 text-sm font-semibold text-ink-900 transition hover:brightness-110 active:scale-[0.97]"
            >
              Create free account
            </button>
            <button
              type="button"
              onClick={dismiss}
              className="h-10 px-2 text-sm text-fg-muted transition-colors hover:text-fg-hi"
            >
              Not now
            </button>
          </div>
        </aside>
      )}
      <AuthDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        callbackUrl={callbackUrl}
        initialMode="signup"
        source={SOURCE}
        title="Keep your taste"
        description="Free. Your watchlist, watched films and picks, saved."
      />
    </>
  );
}
