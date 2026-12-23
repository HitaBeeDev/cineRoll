import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { buildPersonSummary } from "../build-person-summary";
import { getPersonBioPreview } from "../person-bio";
import type { PersonInfoProps } from "../component-props";
import { PersonStats } from "./person-stats";

export function PersonInfo({ person }: PersonInfoProps) {
  const summary = buildPersonSummary(person);

  return (
    <div className="min-w-0 flex-1">
      <p className="mb-3 font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.5em] text-accent">
        ◆ Award Profile
      </p>
      <h1
        className="font-[family-name:var(--font-display)] font-bold leading-[0.9] tracking-tight text-[#f8f8f4]"
        style={{ fontSize: "clamp(2.4rem,6vw,5rem)" }}
      >
        {person.name}
      </h1>
      <PersonStats person={person} />
      {summary && (
        <p className="mt-7 max-w-[68ch] text-[0.95rem] leading-[1.8] text-[#b4b4c4]">{summary}</p>
      )}
      {person.bio && (
        <p className="mt-7 max-w-[68ch] text-[0.9rem] leading-[1.9] text-[#8888a0]">
          {getPersonBioPreview(person.bio, 300)}
        </p>
      )}
      <div className="mt-8">
        <Link
          href={`/browse?person=${encodeURIComponent(person.name)}`}
          prefetch={false}
          className="inline-flex max-w-full items-center gap-2 border border-accent/30 bg-accent/8 px-5 py-2.5 font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.3em] text-accent/80 transition-all hover:border-accent/60 hover:bg-accent/14 hover:text-accent"
        >
          Browse films with {person.name}
          <ArrowUpRight className="h-3 w-3" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
