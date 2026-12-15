"use client";

import { useSession } from "next-auth/react";
import { useTasteSeedSync } from "@/features/home/use-taste-seed-sync";

/** Mounted once for the whole site: see `useTasteSeedSync`. */
export function GuestDataSync() {
  useTasteSeedSync(useSession().data?.user?.id);
  return null;
}
