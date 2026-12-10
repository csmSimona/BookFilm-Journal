import { useMemo, useCallback } from "react";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { cloneDefaultDoc } from "@/lib/demo-data";
import { paletteFromThemes, safePalette } from "@/lib/theme";
import { TEMPLATE_META } from "@/lib/palettes";
import type { ImportedEntry } from "@/lib/laketable";
import { monthlyIDBStorage } from "@/lib/monthly-db";
import { titleKey } from "@/lib/reading-journal/merge";
import type { BackfillItem } from "@/lib/reading-journal/merge";
import { buildPeriodInfo, buildYearPeriod, mergeDocs, periodSignature, yearKeys } from "@/lib/period";
import type {
  Category,
  JournalDesign,
  JournalDoc,
  JournalMeta,
  Palette,
  PaletteId,
  PeriodInfo,
  PeriodMode,
  PosterTheme,
  SingleCategory,
  SingleTemplateId,
  SingleWorkMeta,
  Work,
} from "@/lib/types";
import { dedupeWorks } from "@/lib/period";

export function monthKey(year: number, month: number) {
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function emptyDoc(year: number, month: number): JournalDoc {
  return { year, month, theme: "", summary: "", favorite: "", books: [], films: [], music: [] };
}

/** Build an empty doc from a "YYYY-MM" key. */
export function docFromKey(key: string): JournalDoc {
  const [year, month] = key.split("-").map(Number);
  return emptyDoc(year, month);
}

export interface ImportStats {
  months: number;
  books: number;
  films: number;
  duplicates: number;
  latestKey: string | null;
}

/** User-editable annual-level meta, persisted per year. */
export interface AnnualMeta {
  theme: string;
  summary: string;
  favorite: string;
  keywords: string[];
  quote: string;
}

interface JournalStore {
  docs: Record<string, JournalDoc>;
  activeKey: string;
  periodMode: PeriodMode;
  quarter: { year: number; quarter: number };
  customKeys: string[];
  /** 季度 / 多月份汇总视图单独选定的「本期最爱」，key 为 periodSignature。 */
  periodFavorites: Record<string, string>;
  design: JournalDesign;
  /** 月度海报主题：按月份键（"YYYY-MM"）独立保存，互不影响。 */
  monthThemes: Record<string, PaletteId>;
  /** 年度海报主题：按 `${year}:${templateId}` 独立保存，三张年度海报互不影响。 */
  annualThemes: Record<string, PaletteId>;
  lastSavedAt: number | null;

  // === Annual mode ===
  /** monthly 月度编辑 / annual 年度回顾 / single 单本作品 / import 数据管理 */
  mode: "monthly" | "annual" | "single" | "import";
  annualYear: number;
  /** Per-year overrides for the annual poster theme/summary/favorite + keywords. */
  annualMetas: Record<string, AnnualMeta>;

  // === Single work poster ===
  /** 单本海报当前类型：书籍 / 电影 */
  singleCategory: SingleCategory;
  /** 当前选中的作品引用：指向已有月度记录，不复制数据 */
  singleRef: { key: string; workId: string } | null;
  /** 每个作品独立的海报扩展信息与设计选择，key 为 work.id */
  singleMetas: Record<string, SingleWorkMeta>;

  // === Custom themes ===
  /** 用户自定义配色：id（custom-<ts>）→ 完整 Theme 配置，全局共享。 */
  customThemes: Record<string, PosterTheme>;
  saveCustomTheme: (theme: PosterTheme) => void;
  deleteCustomTheme: (id: string) => void;

  setActiveMonth: (year: number, month: number) => void;
  setActiveKey: (key: string) => void;
  setPeriodMode: (mode: PeriodMode) => void;
  setQuarter: (year: number, quarter: number) => void;
  toggleCustomMonth: (key: string) => void;
  clearCustomMonths: () => void;
  setMeta: (patch: Partial<Omit<JournalMeta, "year" | "month">>) => void;
  setPeriodFavorite: (title: string) => void;
  setDesign: (patch: Partial<JournalDesign>) => void;
  setMonthTheme: (themeId: PaletteId, key?: string) => void;
  setAnnualTheme: (themeId: PaletteId, templateId?: JournalDesign["template"], year?: number) => void;
  addWork: (category: Category, key?: string) => void;
  removeWork: (category: Category, id: string, key?: string) => void;
  updateWork: (category: Category, id: string, patch: Partial<Work>, key?: string) => void;
  moveWork: (category: Category, from: number, to: number, key?: string) => void;
  importEntries: (entries: ImportedEntry[]) => ImportStats;
  /**
   * 阅读手账导入回填：把 Excel/JSON 导入的书按读完日期写入对应月份。
   * 同书已在任意月份（titleKey 对照）则跳过；返回 { added, months }。
   */
  backfillBooks: (items: BackfillItem[]) => { added: number; months: number };
  resetDoc: () => void;
  /** 清空全部月度记录数据（各月份作品/最爱/单本/年度信息），不可恢复；调用方须先向用户二次确认 */
  clearAllData: () => void;
  markSaved: () => void;

  // Annual setters
  setMode: (mode: "monthly" | "annual" | "single" | "import") => void;
  setAnnualYear: (year: number) => void;
  setAnnualMeta: (patch: Partial<AnnualMeta>, year?: number) => void;

  // Single work setters
  setSingleCategory: (category: SingleCategory) => void;
  setSingleRef: (ref: { key: string; workId: string } | null) => void;
  setSingleMeta: (workId: string, patch: Partial<SingleWorkMeta>) => void;
  setSingleTemplate: (template: SingleTemplateId) => void;
  setSingleTheme: (themeId: PaletteId) => void;
}

const DEFAULT_DESIGN: JournalDesign = {
  template: "edition",
  palette: "mist-forest",
  layout: "a",
};

/**
 * 校验持久化的 design：模板或布局已从产品中移除时回退
 * （模板未知 → edition；布局不在当前模板可选列表 → a）。
 */
const sanitizeDesign = (design: JournalDesign): JournalDesign => {
  const meta = TEMPLATE_META[design.template];
  if (!meta) return { ...design, template: "edition", layout: "a" };
  return meta.layouts.some((l) => l.id === design.layout)
    ? design
    : { ...design, layout: "a" };
};

const initialDoc = cloneDefaultDoc();
const FALLBACK_DOC = emptyDoc(initialDoc.year, initialDoc.month);
const INITIAL_KEY = monthKey(initialDoc.year, initialDoc.month);
const INITIAL_QUARTER = Math.ceil(initialDoc.month / 3);

/** Selector for the doc currently being edited. */
export const selectActiveDoc = (s: {
  docs: Record<string, JournalDoc>;
  activeKey: string;
}): JournalDoc => s.docs[s.activeKey] ?? FALLBACK_DOC;

/** Month keys covered by the current statistics period. */
export function selectPeriodKeys(s: {
  docs: Record<string, JournalDoc>;
  periodMode: PeriodMode;
  activeKey: string;
  quarter: { year: number; quarter: number };
  customKeys: string[];
  annualYear?: number;
}): string[] {
  if (s.periodMode === "year") {
    const y = s.annualYear ?? s.docs[s.activeKey]?.year ?? new Date().getFullYear();
    return yearKeys(y).filter((k) => s.docs[k]);
  }
  if (s.periodMode === "month") return [s.activeKey];
  if (s.periodMode === "quarter") {
    const start = (s.quarter.quarter - 1) * 3 + 1;
    return [0, 1, 2].map((i) => monthKey(s.quarter.year, start + i));
  }
  const valid = s.customKeys.filter((key) => s.docs[key]);
  return valid.length ? [...valid].sort() : [s.activeKey];
}

/** Merged, read-only view of every month inside the period.
 *  For year mode, also dedupes works and injects user-edited annualMeta if present. */
export const selectViewDoc = (s: {
  docs: Record<string, JournalDoc>;
  periodMode: PeriodMode;
  activeKey: string;
  quarter: { year: number; quarter: number };
  customKeys: string[];
  periodFavorites?: Record<string, string>;
  annualYear?: number;
  annualMetas?: Record<string, AnnualMeta>;
}): JournalDoc => {
  const keys = selectPeriodKeys(s);
  const raw = mergeDocs(s.docs, keys);

  if (s.periodMode === "year") {
    // Deduplicate merged works across months so repeat entries don't inflate counts.
    const merged: JournalDoc = {
      ...raw,
      books: dedupeWorks(raw.books),
      films: dedupeWorks(raw.films),
      music: dedupeWorks(raw.music),
    };
    const metaKey = String(s.annualYear ?? raw.year);
    const override = (s.annualMetas ?? {})[metaKey];
    if (override) {
      return {
        ...merged,
        theme: merged.theme || override.theme,
        summary: merged.summary || override.summary,
        favorite: merged.favorite || override.favorite,
      };
    }
    return merged;
  }

  if (s.periodMode === "month") return raw;
  const override = (s.periodFavorites ?? {})[periodSignature(s.periodMode, keys)];
  return override === undefined ? raw : { ...raw, favorite: override };
};

export const selectPeriod = (s: {
  docs: Record<string, JournalDoc>;
  periodMode: PeriodMode;
  activeKey: string;
  quarter: { year: number; quarter: number };
  customKeys: string[];
  annualYear?: number;
}): PeriodInfo => {
  if (s.periodMode === "year") {
    const y = s.annualYear ?? s.docs[s.activeKey]?.year ?? new Date().getFullYear();
    return buildYearPeriod(y);
  }
  return buildPeriodInfo(s.periodMode, selectPeriodKeys(s));
};

/** Memoized hooks: derived views must keep a stable reference between renders. */
export function usePeriodKeys(): string[] {
  const docs = useJournalStore((s) => s.docs);
  const periodMode = useJournalStore((s) => s.periodMode);
  const activeKey = useJournalStore((s) => s.activeKey);
  const quarter = useJournalStore((s) => s.quarter);
  const customKeys = useJournalStore((s) => s.customKeys);
  const annualYear = useJournalStore((s) => s.annualYear);
  return useMemo(
    () => selectPeriodKeys({ docs, periodMode, activeKey, quarter, customKeys, annualYear }),
    [docs, periodMode, activeKey, quarter, customKeys, annualYear],
  );
}

export function useViewDoc(): JournalDoc {
  const docs = useJournalStore((s) => s.docs);
  const periodMode = useJournalStore((s) => s.periodMode);
  const activeKey = useJournalStore((s) => s.activeKey);
  const quarter = useJournalStore((s) => s.quarter);
  const customKeys = useJournalStore((s) => s.customKeys);
  const periodFavorites = useJournalStore((s) => s.periodFavorites);
  const annualYear = useJournalStore((s) => s.annualYear);
  const annualMetas = useJournalStore((s) => s.annualMetas);
  const keys = usePeriodKeys();
  return useMemo(
    () =>
      selectViewDoc({
        docs,
        periodMode,
        activeKey,
        quarter,
        customKeys,
        periodFavorites,
        annualYear,
        annualMetas,
      }),
    [docs, periodMode, activeKey, quarter, customKeys, periodFavorites, annualYear, annualMetas, keys],
  );
}

export function usePeriod(): PeriodInfo {
  const docs = useJournalStore((s) => s.docs);
  const periodMode = useJournalStore((s) => s.periodMode);
  const activeKey = useJournalStore((s) => s.activeKey);
  const quarter = useJournalStore((s) => s.quarter);
  const customKeys = useJournalStore((s) => s.customKeys);
  const annualYear = useJournalStore((s) => s.annualYear);
  return useMemo(
    () => selectPeriod({ docs, periodMode, activeKey, quarter, customKeys, annualYear }),
    [docs, periodMode, activeKey, quarter, customKeys, annualYear],
  );
}

/** 当前生效主题 id：月度按月取、年度按「年 + 海报类型」取，未设置时回退 design.palette。 */
export function resolveThemeId(s: {
  mode: "monthly" | "annual";
  design: JournalDesign;
  activeKey: string;
  annualYear: number;
  monthThemes: Record<string, PaletteId>;
  annualThemes: Record<string, PaletteId>;
}): PaletteId {
  if (s.mode === "annual") {
    return (
      s.annualThemes[`${s.annualYear}:${s.design.template}`] ??
      safePalette(s.design.palette).id
    );
  }
  return s.monthThemes[s.activeKey] ?? safePalette(s.design.palette).id;
}

/** 当前生效主题的完整调色板（所有海报模板统一从这里取色，支持自定义配色）。 */
export function useActivePalette(): Palette {
  const mode = useJournalStore((s) => s.mode);
  const design = useJournalStore((s) => s.design);
  const activeKey = useJournalStore((s) => s.activeKey);
  const annualYear = useJournalStore((s) => s.annualYear);
  const monthThemes = useJournalStore((s) => s.monthThemes);
  const annualThemes = useJournalStore((s) => s.annualThemes);
  const customThemes = useJournalStore((s) => s.customThemes);
  const id = useMemo(
    () =>
      mode === "single" || mode === "import"
        ? safePalette(design.palette).id
        : resolveThemeId({ mode, design, activeKey, annualYear, monthThemes, annualThemes }),
    [mode, design, activeKey, annualYear, monthThemes, annualThemes],
  );
  return paletteFromThemes(id, customThemes);
}

/** 一键主题切换：月度写入当前月份，年度写入当前年份 + 当前海报类型。 */
export function useSetActiveTheme(): (themeId: PaletteId) => void {
  const mode = useJournalStore((s) => s.mode);
  const setMonthTheme = useJournalStore((s) => s.setMonthTheme);
  const setAnnualTheme = useJournalStore((s) => s.setAnnualTheme);
  return useCallback(
    (themeId) => {
      if (mode === "annual") setAnnualTheme(themeId);
      else if (mode === "single") useJournalStore.getState().setSingleTheme(themeId);
      else setMonthTheme(themeId);
    },
    [mode, setMonthTheme, setAnnualTheme],
  );
}

/** 单本海报当前引用的作品（直接指向已有月度记录，不复制数据）。 */
export function selectSingleWork(s: {
  docs: Record<string, JournalDoc>;
  singleCategory: SingleCategory;
  singleRef: { key: string; workId: string } | null;
}): { work: Work; docKey: string } | null {
  const ref = s.singleRef;
  if (!ref) return null;
  const work = s.docs[ref.key]?.[s.singleCategory]?.find((w) => w.id === ref.workId);
  return work ? { work, docKey: ref.key } : null;
}

export function useSingleWork(): { work: Work; docKey: string } | null {
  const docs = useJournalStore((s) => s.docs);
  const singleCategory = useJournalStore((s) => s.singleCategory);
  const singleRef = useJournalStore((s) => s.singleRef);
  return useMemo(
    () => selectSingleWork({ docs, singleCategory, singleRef }),
    [docs, singleCategory, singleRef],
  );
}

/** 单本海报生效主题：按作品独立保存，未设置时回退全局 design.palette；支持自定义配色。 */
export function useSinglePalette(): Palette {
  const work = useSingleWork();
  const design = useJournalStore((s) => s.design);
  const singleMetas = useJournalStore((s) => s.singleMetas);
  const customThemes = useJournalStore((s) => s.customThemes);
  const id = work ? singleMetas[work.work.id]?.palette : undefined;
  return paletteFromThemes(id ?? design.palette, customThemes);
}

/** 按作品生成稳定收藏编号（不随机，同一作品永远相同）。 */
export function collectionNoOf(workId: string): string {
  let hash = 0;
  for (let i = 0; i < workId.length; i++) {
    hash = (hash * 31 + workId.charCodeAt(i)) >>> 0;
  }
  return `NO. ${String(hash % 100000).padStart(5, "0")}`;
}

export type WorkSerial = {
  /** 作品所属年份。 */
  year: number;
  /** 当年第 N 本 / 共 M 本。 */
  index: number;
  total: number;
  /** 全部年份累计的第 N 本 / 共 M 本。 */
  allIndex: number;
  allTotal: number;
};

/**
 * 纯函数：作品在同类记录中的序号。
 * 同时返回「当年」与「全部年份」两套序号（均按年月顺序累计）。找不到所属记录时返回 null。
 */
export function workIndexInYear(
  docs: Record<string, JournalDoc>,
  category: Category,
  workId: string,
): WorkSerial | null {
  let docKey: string | null = null;
  for (const [key, doc] of Object.entries(docs)) {
    if (doc[category]?.some((w) => w.id === workId)) {
      docKey = key;
      break;
    }
  }
  if (!docKey) return null;
  const year = docKey.split("-")[0];
  const yearKeys = Object.keys(docs)
    .filter((k) => k.startsWith(`${year}-`))
    .sort();
  const yearWorks = yearKeys.flatMap((k) => docs[k][category] ?? []);
  const idx = yearWorks.findIndex((w) => w.id === workId);
  if (idx < 0 || yearWorks.length === 0) return null;
  // 全部年份累计：所有含同类记录的年月按时间顺序拼接
  const allKeys = Object.keys(docs)
    .filter((k) => (docs[k][category] ?? []).length > 0)
    .sort();
  const allWorks = allKeys.flatMap((k) => docs[k][category] ?? []);
  const allIdx = allWorks.findIndex((w) => w.id === workId);
  return {
    year: Number(year),
    index: idx + 1,
    total: yearWorks.length,
    allIndex: allIdx + 1,
    allTotal: allWorks.length,
  };
}

/** Hook：当前单本作品在同类记录中的序号（当年 + 全部；无数据时为 null，海报据此隐藏序号与分割线）。 */
export function useWorkSerial(workId: string | undefined): WorkSerial | null {
  const docs = useJournalStore((s) => s.docs);
  const category = useJournalStore((s) => s.singleCategory);
  return useMemo(
    () => (workId ? workIndexInYear(docs, category, workId) : null),
    [docs, category, workId],
  );
}

let workSeq = 0;

function emptyWork(category: Category): Work {
  const prefix = category === "books" ? "book" : category === "films" ? "film" : "music";
  return {
    id: `${prefix}-${Date.now()}-${workSeq++}-${Math.random().toString(36).slice(2, 7)}`,
    title: "",
    creator: "",
    year: String(new Date().getFullYear()),
    rating: category === "music" ? undefined : 8,
    note: "",
    cover: "",
  };
}

export const useJournalStore = create<JournalStore>()(
  persist(
    (set, get) => ({
      docs: { [INITIAL_KEY]: initialDoc },
      activeKey: INITIAL_KEY,
      periodMode: "month",
      quarter: { year: initialDoc.year, quarter: INITIAL_QUARTER },
      customKeys: [],
      periodFavorites: {},
      design: DEFAULT_DESIGN,
      monthThemes: {},
      annualThemes: {},
      lastSavedAt: null,

      mode: "monthly",
      annualYear: initialDoc.year,
      annualMetas: {},

      singleCategory: "books",
      singleRef: null,
      singleMetas: {},

      customThemes: {},
      saveCustomTheme: (theme) =>
        set((s) => ({ customThemes: { ...s.customThemes, [theme.id]: theme } })),
      deleteCustomTheme: (id) =>
        set((s) => {
          const next = { ...s.customThemes };
          delete next[id];
          return { customThemes: next };
        }),

      setActiveMonth: (year, month) =>
        set((s) => {
          const key = monthKey(year, month);
          if (s.docs[key]) return { activeKey: key };
          return { activeKey: key, docs: { ...s.docs, [key]: emptyDoc(year, month) } };
        }),

      setActiveKey: (key) =>
        set((s) => (s.docs[key] ? { activeKey: key } : s)),

      setPeriodMode: (mode) =>
        set((s) => {
          if (mode === "quarter") {
            const [year, month] = s.activeKey.split("-").map(Number);
            return { periodMode: mode, quarter: { year, quarter: Math.ceil(month / 3) } };
          }
          if (mode === "custom") {
            return {
              periodMode: mode,
              customKeys: s.customKeys.filter((key) => s.docs[key]),
            };
          }
          return { periodMode: mode };
        }),

      setQuarter: (year, quarter) =>
        set({ periodMode: "quarter", quarter: { year, quarter } }),

      toggleCustomMonth: (key) =>
        set((s) => {
          const exists = s.customKeys.includes(key);
          const next = exists
            ? s.customKeys.filter((item) => item !== key)
            : [...s.customKeys, key];
          return { periodMode: "custom", customKeys: next.sort() };
        }),

      clearCustomMonths: () => set({ customKeys: [] }),

      setMeta: (patch) =>
        set((s) => ({
          docs: { ...s.docs, [s.activeKey]: { ...selectActiveDoc(s), ...patch } },
        })),

      setPeriodFavorite: (title) =>
        set((s) => {
          if (s.periodMode === "month") {
            return { docs: { ...s.docs, [s.activeKey]: { ...selectActiveDoc(s), favorite: title } } };
          }
          const signature = periodSignature(s.periodMode, selectPeriodKeys(s));
          return { periodFavorites: { ...s.periodFavorites, [signature]: title } };
        }),

      setDesign: (patch) => set((s) => ({ design: { ...s.design, ...patch } })),

      setMonthTheme: (themeId, key) =>
        set((s) => ({
          monthThemes: { ...s.monthThemes, [key ?? s.activeKey]: themeId },
        })),

      setAnnualTheme: (themeId, templateId, year) =>
        set((s) => {
          const template = templateId ?? s.design.template;
          const targetYear = year ?? s.annualYear;
          return {
            annualThemes: { ...s.annualThemes, [`${targetYear}:${template}`]: themeId },
          };
        }),

      setMode: (mode) =>
        set((s) => {
          if (mode === "annual" && s.periodMode !== "year") {
            return { mode, periodMode: "year" };
          }
          if (mode === "monthly" && s.periodMode === "year") {
            return { mode, periodMode: "month" };
          }
          return { mode };
        }),

      setAnnualYear: (year) => set({ annualYear: year }),

      setAnnualMeta: (patch, year) =>
        set((s) => {
          const key = String(year ?? s.annualYear);
          const existing: AnnualMeta = s.annualMetas[key] ?? {
            theme: "",
            summary: "",
            favorite: "",
            keywords: [],
            quote: "",
          };
          return {
            annualMetas: { ...s.annualMetas, [key]: { ...existing, ...patch } },
          };
        }),

      setSingleCategory: (category) =>
        set((s) => {
          // 切换类型后若当前作品不属于新类型，清空选择（模板/数据按作品独立保存）
          const ref = s.singleRef;
          if (ref) {
            const work = s.docs[ref.key]?.[category]?.find((w) => w.id === ref.workId);
            if (!work) return { singleCategory: category, singleRef: null };
          }
          return { singleCategory: category };
        }),

      setSingleRef: (ref) => set({ singleRef: ref }),

      setSingleMeta: (workId, patch) =>
        set((s) => ({
          singleMetas: { ...s.singleMetas, [workId]: { ...s.singleMetas[workId], ...patch } },
        })),

      setSingleTemplate: (template) =>
        set((s) => {
          const workId = s.singleRef?.workId;
          if (!workId) return s;
          return {
            singleMetas: {
              ...s.singleMetas,
              [workId]: { ...s.singleMetas[workId], template },
            },
          };
        }),

      setSingleTheme: (themeId) =>
        set((s) => {
          const workId = s.singleRef?.workId;
          if (!workId) return s;
          return {
            singleMetas: {
              ...s.singleMetas,
              [workId]: { ...s.singleMetas[workId], palette: themeId },
            },
          };
        }),

      addWork: (category, key) =>
        set((s) => {
          const targetKey = key ?? s.activeKey;
          const doc = s.docs[targetKey] ?? docFromKey(targetKey);
          return {
            docs: {
              ...s.docs,
              [targetKey]: { ...doc, [category]: [...doc[category], emptyWork(category)] },
            },
          };
        }),

      removeWork: (category, id, key) =>
        set((s) => {
          const targetKey = key ?? s.activeKey;
          const doc = s.docs[targetKey] ?? docFromKey(targetKey);
          const target = doc[category].find((w) => w.id === id);
          const favorite =
            target && doc.favorite === target.title ? "" : doc.favorite;
          const periodFavorites = target
            ? Object.fromEntries(
                Object.entries(s.periodFavorites).filter(([, title]) => title !== target.title),
              )
            : s.periodFavorites;
          return {
            periodFavorites,
            docs: {
              ...s.docs,
              [targetKey]: {
                ...doc,
                favorite,
                [category]: doc[category].filter((w) => w.id !== id),
              },
            },
          };
        }),

      updateWork: (category, id, patch, key) =>
        set((s) => {
          const targetKey = key ?? s.activeKey;
          const doc = s.docs[targetKey] ?? docFromKey(targetKey);
          const list = doc[category];
          const target = list.find((w) => w.id === id);
          const favorite =
            target && typeof patch.title === "string" && doc.favorite === target.title
              ? patch.title
              : doc.favorite;
          const nextTitle = typeof patch.title === "string" ? patch.title : null;
          const periodFavorites =
            target && nextTitle !== null && target.title !== nextTitle
              ? Object.fromEntries(
                  Object.entries(s.periodFavorites).map(([entryKey, title]) => [
                    entryKey,
                    title === target.title ? nextTitle : title,
                  ]),
                )
              : s.periodFavorites;
          return {
            periodFavorites,
            docs: {
              ...s.docs,
              [targetKey]: {
                ...doc,
                favorite,
                [category]: list.map((w) => (w.id === id ? { ...w, ...patch } : w)),
              },
            },
          };
        }),

      moveWork: (category, from, to, key) =>
        set((s) => {
          const targetKey = key ?? s.activeKey;
          const doc = s.docs[targetKey] ?? docFromKey(targetKey);
          const list = [...doc[category]];
          if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) {
            return s;
          }
          const [item] = list.splice(from, 1);
          list.splice(to, 0, item);
          return { docs: { ...s.docs, [targetKey]: { ...doc, [category]: list } } };
        }),

      importEntries: (entries) => {
        const s = get();
        const docs = { ...s.docs };
        const singleMetas = { ...s.singleMetas };
        const touched = new Set<string>();
        const stats: ImportStats = { months: 0, books: 0, films: 0, duplicates: 0, latestKey: null };
        let latest = -1;

        // 清除系统默认示例数据：按示例作品 id 精确匹配，从所有月份中剔除，
        // 保证导入是「替换默认数据」而不是「在默认数据基础上追加」。
        // 先剔除再导入，示例同名的真实记录也不会被误判为重复。
        const demo = cloneDefaultDoc();
        const demoKey = monthKey(demo.year, demo.month);
        const demoIds = new Set(
          [...demo.books, ...demo.films, ...demo.music].map((w) => w.id),
        );
        for (const key of Object.keys(docs)) {
          const doc = docs[key];
          const strip = (list: Work[]) => list.filter((w) => !demoIds.has(w.id));
          const books = strip(doc.books);
          const films = strip(doc.films);
          const music = strip(doc.music);
          if (
            books.length === doc.books.length &&
            films.length === doc.films.length &&
            music.length === doc.music.length
          ) {
            continue; // 该月没有示例数据
          }
          // 本月最爱若指向被剔除的示例作品，从剩余记录中重算（无记录则清空）
          const remaining = [...books, ...films, ...music];
          let favorite = doc.favorite;
          if (favorite && !remaining.some((w) => w.title === favorite)) {
            favorite = remaining.length
              ? remaining.reduce((a, b) => ((b.rating ?? 0) > (a.rating ?? 0) ? b : a), remaining[0])
                  .title
              : "";
          }
          docs[key] = { ...doc, books, films, music, favorite };
        }
        // 示例月份剔除示例作品后既没有新数据、月度信息也仍是默认值 → 整月删除
        const demoDoc = docs[demoKey];
        if (
          demoDoc &&
          demoDoc.books.length === 0 &&
          demoDoc.films.length === 0 &&
          demoDoc.music.length === 0 &&
          demoDoc.theme === demo.theme &&
          demoDoc.summary === demo.summary &&
          (!demoDoc.favorite || demoDoc.favorite === demo.favorite)
        ) {
          delete docs[demoKey];
        }

        for (const entry of entries) {
          const key = monthKey(entry.year, entry.month);
          const doc = docs[key] ?? emptyDoc(entry.year, entry.month);
          const list = doc[entry.category];
          // 单本海报补充信息（制片国家 / 类型 / 观影日期等）写入 singleMetas
          const entryMeta = entry.meta ?? {};
          const applyMeta = (workId: string) => {
            if (!Object.keys(entryMeta).length) return;
            const prev = singleMetas[workId] ?? {};
            const patch: Partial<SingleWorkMeta> = {};
            // 只补空字段：已手动填写过的内容不被导入覆盖
            for (const [k, v] of Object.entries(entryMeta)) {
              const prevValue = (prev as Record<string, unknown>)[k];
              if ((prevValue === undefined || prevValue === "") && v !== undefined && v !== "") {
                (patch as Record<string, unknown>)[k] = v;
              }
            }
            if (Object.keys(patch).length) {
              singleMetas[workId] = { ...prev, ...patch };
            }
          };
          const existing = list.find((w) => w.title === entry.work.title);
          if (existing) {
            stats.duplicates++;
            applyMeta(existing.id); // 已导入过的记录也回填缺失的补充信息
            // 信息合并：已有记录为空的字段用导入数据补齐（不覆盖已填内容）
            const patch: Partial<Work> = {};
            const prevRec = existing as unknown as Record<string, unknown>;
            for (const [k, v] of Object.entries(entry.work)) {
              if (k === "id") continue;
              const pv = prevRec[k];
              if ((pv === undefined || pv === null || pv === "") && v !== undefined && v !== null && v !== "") {
                (patch as Record<string, unknown>)[k] = v;
              }
            }
            if (Object.keys(patch).length) {
              docs[key] = {
                ...doc,
                [entry.category]: list.map((w) => (w.id === existing.id ? { ...w, ...patch } : w)),
              };
            }
            continue;
          }
          const work: Work = {
            ...entry.work,
            id: `${entry.category}-imp-${Date.now()}-${workSeq++}`,
          };
          applyMeta(work.id);
          docs[key] = { ...doc, [entry.category]: [...list, work] };
          touched.add(key);
          if (entry.category === "books") stats.books++;
          else if (entry.category === "films") stats.films++;
          const order = entry.year * 12 + entry.month;
          if (order > latest) {
            latest = order;
            stats.latestKey = key;
          }
        }

        // Fill in a favorite for freshly imported months that do not have one.
        for (const key of touched) {
          const doc = docs[key];
          if (doc.favorite) continue;
          const all = [...doc.books, ...doc.films, ...doc.music].filter((w) => w.title);
          if (!all.length) continue;
          const best = all.reduce((a, b) => ((b.rating ?? 0) > (a.rating ?? 0) ? b : a), all[0]);
          docs[key] = { ...doc, favorite: best.title };
        }
        stats.months = touched.size;

        set({ docs, singleMetas, activeKey: stats.latestKey ?? s.activeKey, periodMode: "month" });
        return stats;
      },

      backfillBooks: (items) => {
        const s = get();
        const docs = { ...s.docs };
        const singleMetas = { ...s.singleMetas };
        const touched = new Set<string>();
        let added = 0;
        let latest = -1;
        let latestKey: string | null = null;

        for (const item of items) {
          const key = monthKey(item.year, item.month);
          const k = titleKey(item.title);
          if (!k) continue;
          const doc = docs[key] ?? emptyDoc(item.year, item.month);
          // 该月已有同书（titleKey 对照）则跳过，不覆盖已有记录
          if (doc.books.some((w) => titleKey(w.title) === k)) continue;

          // 手账 1~10 分 → 直接以 10 分制入库（月度存储体系已统一为 10 分制）
          const rating =
            item.rating != null && Number.isFinite(item.rating) && item.rating > 0
              ? Math.max(1, Math.min(10, Math.round(item.rating)))
              : undefined;
          const work: Work = {
            id: `book-rj-${Date.now()}-${workSeq++}`,
            title: item.title,
            creator: item.author,
            year: "",
            rating,
            note: "",
            cover: item.coverUrl,
            douban: item.doubanUrl,
          };
          docs[key] = { ...doc, books: [...doc.books, work] };

          // 扩展信息写入 singleMetas（与 laketable 导入一致：出版社/起止日期/完整书评）
          const meta: Partial<SingleWorkMeta> = {};
          if (item.publisher.trim()) meta.publisher = item.publisher.trim();
          if (item.startDate) meta.readStart = item.startDate;
          if (item.finishDate) meta.readEnd = item.finishDate;
          if (item.review.trim()) meta.review = item.review.trim();
          if (Object.keys(meta).length) singleMetas[work.id] = meta;

          touched.add(key);
          added++;
          const order = item.year * 12 + item.month;
          if (order > latest) {
            latest = order;
            latestKey = key;
          }
        }

        if (added === 0) return { added: 0, months: 0 };

        // 新归档月份补全最爱（与 importEntries 同策略：取评分最高作品）
        for (const key of touched) {
          const doc = docs[key];
          if (doc.favorite) continue;
          const all = [...doc.books, ...doc.films, ...doc.music].filter((w) => w.title);
          if (!all.length) continue;
          const best = all.reduce((a, b) => ((b.rating ?? 0) > (a.rating ?? 0) ? b : a), all[0]);
          docs[key] = { ...doc, favorite: best.title };
        }

        set({
          docs,
          singleMetas,
          activeKey: latestKey ?? s.activeKey,
          periodMode: "month",
          mode: "monthly",
        });
        return { added, months: touched.size };
      },

      resetDoc: () => {
        const doc = cloneDefaultDoc();
        const key = monthKey(doc.year, doc.month);
        set((s) => ({
          docs: { ...s.docs, [key]: doc },
          activeKey: key,
          periodMode: "month",
          mode: "monthly",
          lastSavedAt: null,
        }));
      },

      clearAllData: () => {
        const now = new Date();
        const y = now.getFullYear();
        const m = now.getMonth() + 1;
        const key = monthKey(y, m);
        set(() => ({
          docs: { [key]: emptyDoc(y, m) },
          activeKey: key,
          periodMode: "month",
          mode: "monthly",
          quarter: { year: y, quarter: Math.ceil(m / 3) },
          customKeys: [],
          periodFavorites: {},
          monthThemes: {},
          annualThemes: {},
          annualMetas: {},
          singleCategory: "books",
          singleRef: null,
          singleMetas: {},
          lastSavedAt: null,
        }));
      },

      markSaved: () => set({ lastSavedAt: Date.now() }),
    }),
    {
      name: "monthly-journal.v1",
      version: 9,
      // 持久化到 IndexedDB（localStorage 5MB 配额会被 base64 封面撑爆；
      // 首次读取自动从 localStorage 迁移旧数据，见 lib/monthly-db.ts）
      storage: createJSONStorage(() => monthlyIDBStorage),
      skipHydration: true,
      partialize: (state) => ({
        docs: state.docs,
        activeKey: state.activeKey,
        periodMode: state.periodMode,
        quarter: state.quarter,
        customKeys: state.customKeys,
        periodFavorites: state.periodFavorites,
        design: state.design,
        monthThemes: state.monthThemes,
        annualThemes: state.annualThemes,
        lastSavedAt: state.lastSavedAt,
        mode: state.mode,
        annualYear: state.annualYear,
        annualMetas: state.annualMetas,
        singleCategory: state.singleCategory,
        singleRef: state.singleRef,
        singleMetas: state.singleMetas,
        customThemes: state.customThemes,
      }),
      migrate: (persisted, version) => {
        const state = persisted as {
          doc?: JournalDoc;
          docs?: Record<string, JournalDoc>;
          activeKey?: string;
          design?: JournalDesign;
          lastSavedAt?: number | null;
          periodMode?: PeriodMode;
          quarter?: { year: number; quarter: number };
          customKeys?: string[];
          periodFavorites?: Record<string, string>;
          monthThemes?: Record<string, PaletteId>;
          annualThemes?: Record<string, PaletteId>;
          singleCategory?: SingleCategory;
          singleRef?: { key: string; workId: string } | null;
          singleMetas?: Record<string, SingleWorkMeta>;
          customThemes?: Record<string, PosterTheme>;
          mode?: "monthly" | "annual";
          annualYear?: number;
          annualMetas?: Record<string, AnnualMeta>;
        };

        /** 旧版 palette id 现已是有效主题，直接透传；未知 id 走兜底。 */
        const mapPalette = (id: string | undefined): PaletteId => safePalette(id).id;

        /** v9：评分存储从 5 分制（0.5 步进）迁移为 10 分制（×2，clamp 1~10）。 */
        const upgradeRatingScale = (
          docs: Record<string, JournalDoc> | undefined,
        ): Record<string, JournalDoc> => {
          if (!docs) return {};
          const conv = (w: Work): Work =>
            typeof w.rating === "number" && w.rating > 0
              ? { ...w, rating: Math.max(1, Math.min(10, w.rating * 2)) }
              : w;
          const out: Record<string, JournalDoc> = {};
          for (const [k, d] of Object.entries(docs)) {
            out[k] = {
              ...d,
              books: d.books.map(conv),
              films: d.films.map(conv),
              music: d.music.map(conv),
            };
          }
          return out;
        };

        const withPeriod = (base: {
          docs: Record<string, JournalDoc>;
          activeKey: string;
          design?: JournalDesign;
          lastSavedAt?: number | null;
          periodMode?: PeriodMode;
          quarter?: { year: number; quarter: number };
          customKeys?: string[];
          periodFavorites?: Record<string, string>;
        }) => {
          const [year, month] = base.activeKey.split("-").map(Number);
          return {
            ...base,
            periodMode: base.periodMode ?? ("month" as PeriodMode),
            quarter: base.quarter ?? { year, quarter: Math.ceil(month / 3) },
            customKeys: base.customKeys ?? [],
            periodFavorites: base.periodFavorites ?? {},
            design: base.design
              ? sanitizeDesign({
                  ...base.design,
                  palette: mapPalette(base.design.palette),
                })
              : DEFAULT_DESIGN,
          };
        };

        const withAnnual = (base: ReturnType<typeof withPeriod>) => {
          const [year] = (base.activeKey ?? `${new Date().getFullYear()}-01`).split("-").map(Number);
          return {
            ...base,
            mode: "monthly" as const,
            annualYear: year,
            annualMetas: {},
          };
        };

        if (version < 2) {
          const doc = state?.doc ?? cloneDefaultDoc();
          const key = monthKey(doc.year, doc.month);
          return withAnnual(
            withPeriod({
              docs: upgradeRatingScale({ [key]: doc }),
              activeKey: key,
              design: state?.design ?? DEFAULT_DESIGN,
              lastSavedAt: state?.lastSavedAt ?? null,
            }),
          );
        }

        const base = state as {
          docs: Record<string, JournalDoc>;
          activeKey: string;
          design?: JournalDesign;
          lastSavedAt?: number | null;
          periodMode?: PeriodMode;
          quarter?: { year: number; quarter: number };
          customKeys?: string[];
          periodFavorites?: Record<string, string>;
          monthThemes?: Record<string, PaletteId>;
          annualThemes?: Record<string, PaletteId>;
          singleCategory?: SingleCategory;
          singleRef?: { key: string; workId: string } | null;
          singleMetas?: Record<string, SingleWorkMeta>;
          customThemes?: Record<string, PosterTheme>;
          mode?: "monthly" | "annual";
          annualYear?: number;
          annualMetas?: Record<string, AnnualMeta>;
        };

        const upgraded = withAnnual(
          withPeriod({
            docs: upgradeRatingScale(base.docs),
            activeKey: base.activeKey,
            design: base.design,
            lastSavedAt: base.lastSavedAt,
            periodMode: base.periodMode,
            quarter: base.quarter,
            customKeys: base.customKeys,
            periodFavorites: base.periodFavorites,
          }),
        );

        // Preserve annual fields if they already exist (freshly persisted v4+).
        return {
          ...upgraded,
          monthThemes: base.monthThemes ?? {},
          annualThemes: base.annualThemes ?? {},
          mode: base.mode ?? upgraded.mode,
          annualYear: base.annualYear ?? upgraded.annualYear,
          annualMetas: base.annualMetas ?? upgraded.annualMetas,
          singleCategory: base.singleCategory ?? "books",
          singleRef: base.singleRef ?? null,
          singleMetas: base.singleMetas ?? {},
          customThemes: base.customThemes ?? {},
        };
      },
    },
  ),
);

export const selectCounts = (doc: JournalDoc) => ({
  books: doc.books.length,
  films: doc.films.length,
  music: doc.music.length,
  total: doc.books.length + doc.films.length + doc.music.length,
});
