import type { Category, JournalDoc, Work } from "./types";
import { dedupeWorks, yearKeys } from "./period";
import { selectCounts } from "@/store/useJournalStore";

/** Per-category aggregate of a year. */
export interface AnnualCategoryStat {
  count: number;
  rated: number;
  avgRating: number | null;
}

/** Everything we can derive from a year's docs, in one pure function. */
export interface AnnualStats {
  year: number;
  activeMonths: number;      // number of months with at least one work
  monthBuckets: number[];    // 12 numbers, each month's total works (deduped)
  categories: Record<Category, AnnualCategoryStat>;
  total: number;             // deduped total of all works
  overallAvgRating: number | null;
  ratedTotal: number;
  busiestMonth: number | null;   // 1-12, month with most works; null if none
  /** Works from the year's docs, merged across all months and deduped. */
  merged: { books: Work[]; films: Work[]; music: Work[] };
}

function categoryStat(works: Work[]): AnnualCategoryStat {
  const rated = works.filter((w) => typeof w.rating === "number");
  return {
    count: works.length,
    rated: rated.length,
    avgRating:
      rated.length === 0
        ? null
        : rated.reduce((s, w) => s + (w.rating ?? 0), 0) / rated.length,
  };
}

/**
 * Build year-wide aggregate statistics from the raw monthly docs map.
 * Deduplicates works across months so repeat entries don't double-count.
 */
export function buildAnnualStats(
  docs: Record<string, JournalDoc>,
  year: number,
): AnnualStats {
  const keys = yearKeys(year);

  // 1. Merge all works per category (keep month order implicit, but we dedupe later).
  const raw = {
    books: [] as Work[],
    films: [] as Work[],
    music: [] as Work[],
  };
  const monthBuckets = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

  for (const key of keys) {
    const doc = docs[key];
    if (!doc) continue;
    // Tally before dedupe so we still know per-month activity correctly.
    const monthTotal = doc.books.length + doc.films.length + doc.music.length;
    if (monthTotal > 0) {
      const m = Number(key.split("-")[1]);
      monthBuckets[m - 1] = monthTotal;
    }
    raw.books.push(...doc.books);
    raw.films.push(...doc.films);
    raw.music.push(...doc.music);
  }

  // 2. Dedupe per category.
  const merged = {
    books: dedupeWorks(raw.books),
    films: dedupeWorks(raw.films),
    music: dedupeWorks(raw.music),
  };

  const categories = {
    books: categoryStat(merged.books),
    films: categoryStat(merged.films),
    music: categoryStat(merged.music),
  };

  const all = [...merged.books, ...merged.films, ...merged.music];
  const rated = all.filter((w) => typeof w.rating === "number");
  const overallAvgRating =
    rated.length === 0
      ? null
      : rated.reduce((s, w) => s + (w.rating ?? 0), 0) / rated.length;

  const busiestMonth = monthBuckets.reduce(
    (best, v, i) => (v > best.v ? { v, m: i + 1 } : best),
    { v: 0, m: 0 },
  );

  return {
    year,
    activeMonths: monthBuckets.filter((v) => v > 0).length,
    monthBuckets,
    categories,
    total: all.length,
    ratedTotal: rated.length,
    overallAvgRating,
    busiestMonth: busiestMonth.v > 0 ? busiestMonth.m : null,
    merged,
  };
}

/** Get every year that has at least one doc in the store. */
export function allYears(docs: Record<string, JournalDoc>): number[] {
  const years = new Set<number>();
  for (const key of Object.keys(docs)) {
    const y = Number(key.split("-")[0]);
    if (!Number.isNaN(y)) years.add(y);
  }
  return [...years].sort((a, b) => b - a);
}
