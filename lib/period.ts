import { MONTH_CN, MONTH_EN } from "./types";
import type { JournalDoc, PeriodInfo, PeriodMode, Work } from "./types";

const QUARTER_CN = ["一", "二", "三", "四"];

const MONTH_ABBR = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

export function formatMonthKey(key: string) {
  const [year, month] = key.split("-");
  return `${year}.${month}`;
}

export function quarterMonths(quarter: number) {
  return [(quarter - 1) * 3 + 1, (quarter - 1) * 3 + 2, (quarter - 1) * 3 + 3];
}

/**
 * Describe the selected months by name, folding consecutive runs into ranges
 * (e.g. "JAN–MAY · AUG · OCT–DEC"). Years are shown only when the selection
 * spans more than one year.
 */
export function describeMonths(sortedKeys: string[]): { en: string; cn: string } {
  if (sortedKeys.length === 0) return { en: "", cn: "" };

  const points = sortedKeys.map((key) => {
    const [year, month] = key.split("-").map(Number);
    return { year, month };
  });
  const multiYear = points[0].year !== points[points.length - 1].year;

  const runs: { start: { year: number; month: number }; end: { year: number; month: number } }[] = [];
  for (const point of points) {
    const run = runs[runs.length - 1];
    if (run) {
      const next =
        run.end.month === 12
          ? { year: run.end.year + 1, month: 1 }
          : { year: run.end.year, month: run.end.month + 1 };
      if (next.year === point.year && next.month === point.month) {
        run.end = point;
        continue;
      }
    }
    runs.push({ start: point, end: point });
  }

  const en = runs
    .map(({ start, end }) => {
      const from = MONTH_ABBR[start.month - 1];
      const to = MONTH_ABBR[end.month - 1];
      if (start.year === end.year && start.month === end.month) {
        return multiYear ? `${from} ${start.year}` : from;
      }
      if (start.year === end.year) {
        return multiYear ? `${from}–${to} ${start.year}` : `${from}–${to}`;
      }
      return `${from} ${start.year}–${to} ${end.year}`;
    })
    .join(" · ");

  const cn = runs
    .map(({ start, end }) => {
      const from = MONTH_CN[start.month - 1];
      const to = MONTH_CN[end.month - 1];
      if (start.year === end.year && start.month === end.month) {
        return multiYear ? `${start.year}年${from}` : from;
      }
      if (start.year === end.year) {
        return multiYear ? `${start.year}年${from}–${to}` : `${from}–${to}`;
      }
      return `${start.year}年${from}–${end.year}年${to}`;
    })
    .join("、");

  return { en, cn };
}

/** Chinese period label prefixed with the year, e.g. "2026年十月". */
export function periodLabelCn(period: PeriodInfo): string {
  // Multi-year labels already carry a year on every month segment.
  if (period.yearLabel.includes("–")) return period.monthsCn;
  return `${period.yearLabel}年${period.monthsCn}`;
}

/** English period label without the year, for poster headlines. */
export function periodTitleEn(period: PeriodInfo): string {
  return period.en.replace(/\s*\d{4}/g, "");
}

/** Chinese period label without the year, for poster headlines. */
export function periodTitleCn(period: PeriodInfo): string {
  return period.cn.replace(/\d{4}年/g, "");
}

export function buildPeriodInfo(mode: PeriodMode, keys: string[]): PeriodInfo {
  const sorted = [...new Set(keys)].sort();
  const fallback = sorted[0] ?? "2026-11";

  if (mode === "month") {
    const [year, month] = fallback.split("-").map(Number);
    const padMonth = String(month).padStart(2, "0");
    return {
      mode,
      isAggregate: false,
      big: padMonth,
      en: MONTH_EN[month - 1] ?? "",
      cn: MONTH_CN[month - 1] ?? "",
      monthsEn: MONTH_EN[month - 1] ?? "",
      monthsCn: MONTH_CN[month - 1] ?? "",
      volLabel: padMonth,
      yearLabel: String(year),
      rangeText: `${year}.${padMonth}`,
      fileSlug: `${year}-${padMonth}`,
    };
  }

  if (mode === "quarter") {
    const [year, month] = fallback.split("-").map(Number);
    const quarter = Math.ceil(month / 3);
    const start = String((quarter - 1) * 3 + 1).padStart(2, "0");
    const end = String(quarter * 3).padStart(2, "0");
    const described = describeMonths(
      quarterMonths(quarter).map((m) => `${year}-${String(m).padStart(2, "0")}`),
    );
    return {
      mode,
      isAggregate: true,
      big: `Q${quarter}`,
      en: `QUARTER ${quarter}`,
      cn: `第${QUARTER_CN[quarter - 1]}季度`,
      monthsEn: described.en,
      monthsCn: described.cn,
      volLabel: `Q${quarter}`,
      yearLabel: String(year),
      rangeText: `${year}.${start} — ${year}.${end}`,
      fileSlug: `${year}-Q${quarter}`,
    };
  }

  const months = sorted.length;
  const first = fallback;
  const last = sorted[sorted.length - 1] ?? fallback;
  const [firstYear, firstMonth] = first.split("-");
  const [lastYear, lastMonth] = last.split("-");

  if (months <= 1) {
    const [year, month] = first.split("-").map(Number);
    const padMonth = String(month).padStart(2, "0");
    return {
      mode,
      isAggregate: false,
      big: padMonth,
      en: MONTH_EN[month - 1] ?? "",
      cn: MONTH_CN[month - 1] ?? "",
      monthsEn: MONTH_EN[month - 1] ?? "",
      monthsCn: MONTH_CN[month - 1] ?? "",
      volLabel: padMonth,
      yearLabel: String(year),
      rangeText: `${year}.${padMonth}`,
      fileSlug: `${year}-${padMonth}`,
    };
  }

  const sameYear = firstYear === lastYear;
  const described = describeMonths(sorted);
  return {
    mode,
    isAggregate: true,
    big: described.en,
    en: described.en,
    cn: described.cn,
    monthsEn: described.en,
    monthsCn: described.cn,
    volLabel: `${months}M`,
    yearLabel: sameYear ? firstYear : `${firstYear}–${lastYear}`,
    rangeText: sameYear
      ? `${firstYear}.${firstMonth} — ${firstYear}.${lastMonth}`
      : `${firstYear}.${firstMonth} — ${lastYear}.${lastMonth}`,
    fileSlug: `${firstYear}-${firstMonth}_${lastYear}-${lastMonth}`,
  };
}

function bestRated(works: Work[]): string {
  const rated = works.filter((work) => work.title);
  if (rated.length === 0) return "";
  const best = rated.reduce((a, b) => ((b.rating ?? 0) > (a.rating ?? 0) ? b : a), rated[0]);
  return best.title;
}

/** Stable signature of a period, used to persist aggregate-level overrides. */
export function periodSignature(mode: PeriodMode, keys: string[]): string {
  const sorted = [...new Set(keys)].sort();
  return `${mode}:${sorted.join(",")}`;
}

/** Build the 12 YYYY-MM keys for a given year, in order. */
export function yearKeys(year: number): string[] {
  return Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`);
}

/** Build a PeriodInfo describing a whole year. */
export function buildYearPeriod(year: number): PeriodInfo {
  return {
    mode: "year",
    isAggregate: true,
    big: `${year}`,
    en: `ANNUAL ${year}`,
    cn: `${year}年`,
    monthsEn: "JAN · FEB · MAR · APR · MAY · JUN · JUL · AUG · SEP · OCT · NOV · DEC",
    monthsCn: "一月、二月、三月、四月、五月、六月、七月、八月、九月、十月、十一月、十二月",
    volLabel: "A/R",
    yearLabel: String(year),
    rangeText: `${year}.01 — ${year}.12`,
    fileSlug: String(year),
  };
}

/** Collapse a flat work list by `title+creator` to avoid double-counting duplicates. */
export function dedupeWorks<T extends { title: string; creator: string }>(works: T[]): T[] {
  const seen = new Set<string>();
  return works.filter((w) => {
    const k = `${w.title.trim()}||${w.creator.trim()}`;
    if (seen.has(k) || !w.title.trim()) return false;
    seen.add(k);
    return true;
  });
}

/** Merge the docs inside a period into one read-only view used by the poster. */
export function mergeDocs(
  docs: Record<string, JournalDoc>,
  keys: string[],
): JournalDoc {
  const sorted = [...new Set(keys)].sort();
  const last = docs[sorted[sorted.length - 1] ?? ""];
  const merged: JournalDoc = {
    year: last?.year ?? 2026,
    month: last?.month ?? 11,
    theme: "",
    summary: "",
    favorite: "",
    books: [],
    films: [],
    music: [],
  };

  for (const key of sorted) {
    const doc = docs[key];
    if (!doc) continue;
    merged.books.push(...doc.books);
    merged.films.push(...doc.films);
    merged.music.push(...doc.music);
  }

  if (sorted.length === 1 && last) {
    merged.theme = last.theme;
    merged.summary = last.summary;
    merged.favorite = last.favorite;
  } else {
    merged.favorite = bestRated([...merged.books, ...merged.films, ...merged.music]);
  }

  return merged;
}
