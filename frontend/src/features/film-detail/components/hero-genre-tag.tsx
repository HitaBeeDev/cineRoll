import Link from "next/link";
import { Tag } from "lucide-react";
import { formatGenre } from "@/lib/format/format-genre";
import type { HeroGenreTagProps } from "../component-props";

export function HeroGenreTag({ genre }: HeroGenreTagProps) {
  return (
    <Link
      href={`/browse?genre=${encodeURIComponent(genre)}`}
      prefetch={false}
      className="group inline-flex items-center gap-1.5 rounded-[3px] border border-white/12 bg-white/[0.04] px-2.5 py-1.5 font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.18em] text-white/55 backdrop-blur-sm transition-colors hover:border-accent/45 hover:bg-accent/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <Tag
        className="h-3 w-3 opacity-45 transition-opacity group-hover:opacity-90"
        aria-hidden
      />
      {/* The link keeps the stored genre (what the browse filter matches on);
          only the label is shortened. */}
      {formatGenre(genre)}
    </Link>
  );
}
