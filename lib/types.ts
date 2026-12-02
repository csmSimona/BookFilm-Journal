export type Category = "books" | "films" | "music";

export type PeriodMode = "month" | "quarter" | "custom";

export interface PeriodInfo {
  mode: PeriodMode;
  isAggregate: boolean;
  /** Big numeral/digit block used by the NOTES template, e.g. "07", "Q3", "MAY–NOV". */
  big: string;
  /** Latin heading, e.g. "JULY", "QUARTER 3", "MAY–NOV · DEC". */
  en: string;
  /** Chinese heading, e.g. "七月", "第三季度", "五月–十一月、十二月". */
  cn: string;
  /** Latin month description, e.g. "JULY", "JUL · AUG · SEP", "MAY–NOV". */
  monthsEn: string;
  /** Chinese month description, e.g. "七月", "七月、八月、九月", "五月–十一月". */
  monthsCn: string;
  volLabel: string;
  yearLabel: string;
  rangeText: string;
  fileSlug: string;
}

export type TemplateId =
  | "museum"
  | "library"
  | "monthly"
  | "gazette"
  | "filmroll"
  | "moodboard"
  | "personal"
  | "report"
  | "edition"
  | "collection"
  | "notes";
export type PaletteId = "ivory" | "sage" | "ink" | "sand" | "mist" | "forest";
export type LayoutId = "a" | "b" | "c" | "d";

export interface Work {
  id: string;
  title: string;
  creator: string;
  year?: string;
  rating?: number;
  note: string;
  cover: string;
}

export interface JournalMeta {
  year: number;
  month: number;
  theme: string;
  summary: string;
  favorite: string;
}

export interface JournalDoc extends JournalMeta {
  books: Work[];
  films: Work[];
  music: Work[];
}

export interface JournalDesign {
  template: TemplateId;
  palette: PaletteId;
  layout: LayoutId;
}

export interface Palette {
  id: PaletteId;
  name: string;
  latinName: string;
  bg: string;
  ink: string;
  soft: string;
  line: string;
  accent: string;
  surface: string;
}

export const CATEGORY_META: Record<
  Category,
  { index: string; cn: string; en: string; creatorLabel: string; unit: string }
> = {
  books: { index: "01", cn: "阅读", en: "READING", creatorLabel: "作者", unit: "本" },
  films: { index: "02", cn: "观影", en: "SCREENING", creatorLabel: "导演", unit: "部" },
  music: { index: "03", cn: "音乐", en: "LISTENING", creatorLabel: "音乐人", unit: "张" },
};

export const MONTH_EN = [
  "JANUARY",
  "FEBRUARY",
  "MARCH",
  "APRIL",
  "MAY",
  "JUNE",
  "JULY",
  "AUGUST",
  "SEPTEMBER",
  "OCTOBER",
  "NOVEMBER",
  "DECEMBER",
];

export const MONTH_CN = [
  "一月",
  "二月",
  "三月",
  "四月",
  "五月",
  "六月",
  "七月",
  "八月",
  "九月",
  "十月",
  "十一月",
  "十二月",
];

export const WEEKDAY_NOTE = "A PERSONAL RECORD OF BOOKS, FILMS & MUSIC";

export interface Entry {
  work: Work;
  category: Category;
}

export function flattenWorks(doc: JournalDoc): Entry[] {
  return [
    ...doc.books.map((work) => ({ work, category: "books" as Category })),
    ...doc.films.map((work) => ({ work, category: "films" as Category })),
    ...doc.music.map((work) => ({ work, category: "music" as Category })),
  ];
}
