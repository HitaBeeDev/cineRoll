"use client";

import { Dialog } from "@/components/ui/dialog/dialog";
import { DialogContent } from "@/components/ui/dialog/dialog-content";
import { DialogDescription } from "@/components/ui/dialog/dialog-description";
import { DialogHeader } from "@/components/ui/dialog/dialog-header";
import { DialogTitle } from "@/components/ui/dialog/dialog-title";
import { SignInOptions } from "@/components/auth/sign-in-options";
import type { Mode } from "@/components/auth/sign-in-options/types";

type AuthDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Where to return after auth — carries the user back to finish their action. */
  callbackUrl: string;
  title?: string | undefined;
  description?: string | undefined;
  initialMode?: Mode | undefined;
  source?: string | undefined;
};

/**
 * Inline sign-in modal raised at the moment of intent (rate, comment …).
 * The action that triggered it is persisted separately and replayed on return,
 * so closing the loop doesn't make the user redo their input.
 */
export function AuthDialog({
  open,
  onOpenChange,
  callbackUrl,
  title = "Sign in to continue",
  description = "Your action is saved — finish signing in and we'll pick up right where you left off.",
  initialMode,
  source = "auth_dialog",
}: AuthDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm border-edge bg-ink-900">
        <DialogHeader>
          <DialogTitle className="font-[family-name:var(--font-display)] text-2xl font-bold text-fg-hi">
            {title}
          </DialogTitle>
          <DialogDescription className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.18em] text-[#888899]">
            {description}
          </DialogDescription>
        </DialogHeader>
        <SignInOptions callbackUrl={callbackUrl} initialMode={initialMode} source={source} />
      </DialogContent>
    </Dialog>
  );
}
