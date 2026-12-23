import type { ReactNode } from "react";
import Link from "next/link";
import { Dices } from "lucide-react";
import type { AwardRollLink } from "../award-roll-link";
import { AppHeader } from "@/components/app-header";
import { LastUpdated } from "@/components/last-updated";
import { fetchCatalogUpdated } from "@/lib/api/fetch-catalog-updated";
import { Breadcrumbs, type Crumb } from "@/components/breadcrumbs/breadcrumbs";
import { RelatedPages, type RelatedLink } from "./related-pages";

/**
 * Layout every hub page shares: header, breadcrumbs, h1, intro, content, and a
 * "Related pages" block ending every page.
 */
export async function AwardPageShell({
  crumbs,
  title,
  intro,
  related,
  roll,
  children,
}: {
  crumbs: Crumb[];
  title: string;
  intro: ReactNode;
  /** Links that fit this page, shown before the standard hubs. */
  related?: RelatedLink[];
  /** A "Roll a random …" link drawing one film from what this page lists. */
  roll?: AwardRollLink | undefined;
  children: ReactNode;
}) {
  // Hub pages are built from the whole catalogue, so they date from its last change.
  const updatedAt = await fetchCatalogUpdated();

  return (
    <main className="min-h-screen bg-ink-950 text-fg-hi">
      <AppHeader />
      <section className="border-b border-white/10 bg-[#0b0b12]">
        <div className="mx-auto max-w-5xl px-6 py-12 lg:px-10">
          <Breadcrumbs crumbs={crumbs} />
          <h1 className="mt-5 font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight sm:text-5xl">
            {title}
          </h1>
          <div className="mt-5 max-w-3xl space-y-4 text-base leading-7 text-[#b4b4c4]">{intro}</div>
          {roll && (
            <Link
              href={roll.href}
              prefetch={false}
              // An action, not a page: keeps crawlers from rolling.
              rel="nofollow"
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-ink-900 transition hover:brightness-110 active:scale-[0.97]"
            >
              <Dices className="h-4 w-4" aria-hidden />
              {roll.label}
            </Link>
          )}
          <LastUpdated iso={updatedAt} className="mt-6" />
        </div>
      </section>
      <div className="mx-auto max-w-5xl space-y-12 px-6 py-12 lg:px-10">
        {children}
        <RelatedPages current={crumbs.at(-1)?.href ?? ""} links={related ?? []} />
      </div>
    </main>
  );
}
