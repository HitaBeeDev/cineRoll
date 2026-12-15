"use client";

import { SessionProvider } from "next-auth/react";
import { AccountDeletedToast } from "@/components/account-deleted-toast";
import { ToastProvider } from "@/components/ui/toast/toast-provider";
import { GuestDataSync } from "@/components/guest-data-sync";
import { GuestSignupNudge } from "@/components/guest-signup-nudge/guest-signup-nudge";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ToastProvider>
        <AccountDeletedToast />
        <GuestDataSync />
        <GuestSignupNudge />
        {children}
      </ToastProvider>
    </SessionProvider>
  );
}
