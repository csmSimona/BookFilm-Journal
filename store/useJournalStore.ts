import { useMemo } from "react";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { cloneDefaultDoc } from "@/lib/demo-data";
import type { ImportedEntry } from "@/lib/laketable";
import { buildPeriodInfo, mergeDocs, periodSignature } from "@/lib/period";
import type {
  Category,
  JournalDesign,
  JournalDoc,
  JournalMeta,
  PeriodInfo,
  PeriodMode,
  Work,
} from "@/lib/types";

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

interface JournalStore {
  docs: Record<string, JournalDoc>;
  activeKey: string;
  periodMode: PeriodMode;
  quarter: { year: number; quarter: number };
  customKeys: string[];
  /** 季度 / 多月份汇总视图单独选定的「本期最爱」，key 为 periodSignature。 */
  periodFavorites: Record<string, string>;
  design: JournalDesign;
  lastSavedAt: number | null;
  setActiveMonth: (year: number, month: number) => void;
  setActiveKey: (key: string) => void;
  setPeriodMode: (mode: PeriodMode) => void;
  setQuarter: (year: number, quarter: number) => void;
  toggleCustomMonth: (key: string) => void;
  clearCustomMonths: () => void;
  setMeta: (patch: Partial<Omit<JournalMeta, "year" | "month">>) => void;
  setPeriodFavorite: (title: string) => void;
  setDesign: (patch: Partial<JournalDesign>) => void;
  addWork: (category: Category, key?: string) => void;
  removeWork: (category: Category, id: string, key?: string) => void;
  updateWork: (category: Category, id: string, patch: Partial<Work>, key?: string) => void;
  moveWork: (category: Category, from: number, to: number, key?: string) => void;
  importEntries: (entries: ImportedEntry[]) => ImportStats;
  resetDoc: () => void;
  markSaved: () => void;
}

const DEFAULT_DESIGN: JournalDesign = {
  template: "edition",
  palette: "ivory",
  layout: "a",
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
}): string[] {
  if (s.periodMode === "month") return [s.activeKey];
  if (s.periodMode === "quarter") {
    const start = (s.quarter.quarter - 1) * 3 + 1;
    return [0, 1, 2].map((i) => monthKey(s.quarter.year, start + i));
  }
  const valid = s.customKeys.filter((key) => s.docs[key]);
  return valid.length ? [...valid].sort() : [s.activeKey];
}

/** Merged, read-only view of every month inside the period. */
export const selectViewDoc = (s: {
  docs: Record<string, JournalDoc>;
  periodMode: PeriodMode;
  activeKey: string;
  quarter: { year: number; quarter: number };
  customKeys: string[];
  periodFavorites?: Record<string, string>;
}): JournalDoc => {
  const keys = selectPeriodKeys(s);
  const merged = mergeDocs(s.docs, keys);
  if (s.periodMode === "month") return merged;
  const override = (s.periodFavorites ?? {})[periodSignature(s.periodMode, keys)];
  return override === undefined ? merged : { ...merged, favorite: override };
};

export const selectPeriod = (s: {
  docs: Record<string, JournalDoc>;
  periodMode: PeriodMode;
  activeKey: string;
  quarter: { year: number; quarter: number };
  customKeys: string[];
}): PeriodInfo => buildPeriodInfo(s.periodMode, selectPeriodKeys(s));

/** Memoized hooks: derived views must keep a stable reference between renders. */
export function usePeriodKeys(): string[] {
  const docs = useJournalStore((s) => s.docs);
  const periodMode = useJournalStore((s) => s.periodMode);
  const activeKey = useJournalStore((s) => s.activeKey);
  const quarter = useJournalStore((s) => s.quarter);
  const customKeys = useJournalStore((s) => s.customKeys);
  return useMemo(
    () => selectPeriodKeys({ docs, periodMode, activeKey, quarter, customKeys }),
    [docs, periodMode, activeKey, quarter, customKeys],
  );
}

export function useViewDoc(): JournalDoc {
  const docs = useJournalStore((s) => s.docs);
  const periodMode = useJournalStore((s) => s.periodMode);
  const activeKey = useJournalStore((s) => s.activeKey);
  const quarter = useJournalStore((s) => s.quarter);
  const customKeys = useJournalStore((s) => s.customKeys);
  const periodFavorites = useJournalStore((s) => s.periodFavorites);
  const keys = usePeriodKeys();
  return useMemo(
    () => selectViewDoc({ docs, periodMode, activeKey, quarter, customKeys, periodFavorites }),
    [docs, periodMode, activeKey, quarter, customKeys, periodFavorites, keys],
  );
}

export function usePeriod(): PeriodInfo {
  const periodMode = useJournalStore((s) => s.periodMode);
  const keys = usePeriodKeys();
  return useMemo(() => buildPeriodInfo(periodMode, keys), [periodMode, keys]);
}

let workSeq = 0;

function emptyWork(category: Category): Work {
  const prefix = category === "books" ? "book" : category === "films" ? "film" : "music";
  return {
    id: `${prefix}-${Date.now()}-${workSeq++}-${Math.random().toString(36).slice(2, 7)}`,
    title: "",
    creator: "",
    year: String(new Date().getFullYear()),
    rating: category === "music" ? undefined : 4,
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
      lastSavedAt: null,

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
        const touched = new Set<string>();
        const stats: ImportStats = { months: 0, books: 0, films: 0, duplicates: 0, latestKey: null };
        let latest = -1;

        for (const entry of entries) {
          const key = monthKey(entry.year, entry.month);
          const doc = docs[key] ?? emptyDoc(entry.year, entry.month);
          const list = doc[entry.category];
          if (list.some((w) => w.title === entry.work.title)) {
            stats.duplicates++;
            continue;
          }
          const work: Work = {
            ...entry.work,
            id: `${entry.category}-imp-${Date.now()}-${workSeq++}`,
          };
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

        // Drop the untouched demo doc so the archive only shows real records.
        const demo = cloneDefaultDoc();
        const demoKey = monthKey(demo.year, demo.month);
        if (touched.size > 0 && docs[demoKey] && !touched.has(demoKey)) {
          if (JSON.stringify(docs[demoKey]) === JSON.stringify(demo)) {
            delete docs[demoKey];
          }
        }

        set({ docs, activeKey: stats.latestKey ?? s.activeKey, periodMode: "month" });
        return stats;
      },

      resetDoc: () => {
        const doc = cloneDefaultDoc();
        const key = monthKey(doc.year, doc.month);
        set((s) => ({
          docs: { ...s.docs, [key]: doc },
          activeKey: key,
          periodMode: "month",
          lastSavedAt: null,
        }));
      },

      markSaved: () => set({ lastSavedAt: Date.now() }),
    }),
    {
      name: "monthly-journal.v1",
      version: 3,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        docs: state.docs,
        activeKey: state.activeKey,
        periodMode: state.periodMode,
        quarter: state.quarter,
        customKeys: state.customKeys,
        periodFavorites: state.periodFavorites,
        design: state.design,
        lastSavedAt: state.lastSavedAt,
      }),
      migrate: (persisted, version) => {
        const state = persisted as {
          doc?: JournalDoc;
          docs?: Record<string, JournalDoc>;
          activeKey?: string;
          design?: JournalDesign;
          lastSavedAt?: number | null;
        };

        const withPeriod = (base: {
          docs: Record<string, JournalDoc>;
          activeKey: string;
          design?: JournalDesign;
          lastSavedAt?: number | null;
        }) => {
          const [year, month] = base.activeKey.split("-").map(Number);
          return {
            ...base,
            periodMode: "month" as PeriodMode,
            quarter: { year, quarter: Math.ceil(month / 3) },
            customKeys: [],
          };
        };
        if (version < 2) {
          const doc = state?.doc ?? cloneDefaultDoc();
          const key = monthKey(doc.year, doc.month);
          return withPeriod({
            docs: { [key]: doc },
            activeKey: key,
            design: state?.design ?? DEFAULT_DESIGN,
            lastSavedAt: state?.lastSavedAt ?? null,
          });
        }

        const base = state as {
          docs: Record<string, JournalDoc>;
          activeKey: string;
          design?: JournalDesign;
          lastSavedAt?: number | null;
        };
        return withPeriod(base);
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
