import { create } from "zustand";
import { readingJournalDB as db } from "@/lib/reading-journal/db";
import {
  sortBooks as importedSortBooks,
  journalBookFromMonthlyEntry,
  titleKey,
} from "@/lib/reading-journal/merge";
import type { ImportedEntry } from "@/lib/laketable";
import type { DuplicateStrategy, ImportPreview, ImportStats, JournalBook } from "@/lib/reading-journal/types";

/**
 * 数字阅读手账的运行时 store（不持久化）。
 * 数据真身在 IndexedDB：启动水合、写操作先落 idb 再同步内存。
 */

interface ReadingJournalState {
  hydrated: boolean;
  books: JournalBook[];
  currentBookId: string | null;
  /** 每本书阅读进度（翻到的页索引，0 基） */
  progress: Record<string, number>;

  hydrate(): Promise<void>;
  /** 空库时载入示例数据（可随时手动触发） */
  loadSample(): Promise<void>;
  setCurrentBook(id: string | null): void;
  setProgress(bookId: string, page: number): void;
  /** 用户在预览页确认后正式导入；返回导入统计 */
  commitImport(preview: ImportPreview, strategy: DuplicateStrategy): Promise<ImportStats>;
  /**
   * 月度 .laketable 导入同步：书籍类条目 upsert 进手账库。
   * 仅新增库中不存在的书（titleKey 对照）；已有书一律不覆盖（书摘以手账库为准）。
   * 返回实际新增的书本数。未水合时先自动水合，防止误判空库导致重复写入。
   */
  syncFromMonthly(entries: ImportedEntry[]): Promise<number>;
  removeBook(id: string): Promise<void>;
  /** 清空全部数据（书籍/书摘/进度），不可恢复；调用方须先向用户二次确认 */
  clearAll(): Promise<void>;
}

/** 年份升序（从早到晚），同年按 finishDate 升序（复用 merge.ts 的统一实现） */
const sortBooks = importedSortBooks;

export const useReadingJournalStore = create<ReadingJournalState>((set, get) => ({
  hydrated: false,
  books: [],
  currentBookId: null,
  progress: {},

  async hydrate() {
    if (get().hydrated) return;
    const [books, progress, lastBookId] = await Promise.all([
      db.getAllBooks(),
      db.getMeta<Record<string, number>>("progress"),
      db.getMeta<string>("lastBookId"),
    ]);
    const sorted = sortBooks(books);
    const restoreId = lastBookId && sorted.some((b) => b.id === lastBookId) ? lastBookId : sorted[0]?.id ?? null;
    set({
      hydrated: true,
      books: sorted,
      progress: progress ?? {},
      currentBookId: restoreId,
    });
  },

  async loadSample() {
    const { SAMPLE_BOOKS } = await import("@/lib/reading-journal/sample-data");
    const stamped = SAMPLE_BOOKS.map((b) => ({ ...b, updatedAt: Date.now() }));
    await db.putBooks(stamped);
    const nextId = get().currentBookId ?? stamped[0].id;
    if (!get().currentBookId) void db.setMeta("lastBookId", nextId);
    set({ books: sortBooks(get().books.concat(stamped)), currentBookId: nextId });
  },

  setCurrentBook(id) {
    set({ currentBookId: id });
    void db.setMeta("lastBookId", id);
  },

  setProgress(bookId, page) {
    const next = { ...get().progress, [bookId]: page };
    set({ progress: next });
    void db.setMeta("progress", next);
  },

  async commitImport(preview, strategy) {
    if (strategy === "cancel") {
      return { books: 0, notes: 0, skipped: preview.valid.length, failed: preview.errors.length };
    }
    const dupIds = new Set(preview.duplicates.map((d) => d.incoming.id));
    // 跳过策略：重复书不入库；更新策略：重复书整体替换（含 notes，避免产生重复笔记）
    let upserts = preview.valid.filter((b) => !dupIds.has(b.id));
    let skipped = preview.valid.length - upserts.length;
    const staleIds: string[] = [];
    if (strategy === "update") {
      upserts = preview.valid;
      skipped = 0;
      for (const d of preview.duplicates) {
        if (d.existing.id !== d.incoming.id) staleIds.push(d.existing.id);
      }
    }
    const stamped = upserts.map((b) => ({ ...b, updatedAt: Date.now() }));
    if (staleIds.length) await db.deleteBooks(staleIds);
    await db.putBooks(stamped);

    const map = new Map(get().books.map((b) => [b.id, b]));
    staleIds.forEach((id) => map.delete(id));
    stamped.forEach((b) => map.set(b.id, b));
    const books = sortBooks([...map.values()]);
    set({ books, currentBookId: get().currentBookId ?? books[0]?.id ?? null });

    return {
      books: stamped.length,
      notes: stamped.reduce((s, b) => s + b.notes.length, 0),
      skipped,
      failed: preview.errors.length,
    };
  },

  async syncFromMonthly(entries) {
    // 未水合先水合：主工作台路由上手账 store 可能尚未加载，
    // 否则空内存态会让 existingKeys 全空、造成重复入库
    await get().hydrate();
    const existingKeys = new Set(get().books.map((b) => titleKey(b.title)));
    const seen = new Set<string>();
    const toAdd: JournalBook[] = [];
    for (const entry of entries) {
      if (entry.category !== "books") continue;
      const title = entry.work.title?.trim();
      if (!title) continue;
      const k = titleKey(title);
      if (!k || existingKeys.has(k) || seen.has(k)) continue;
      seen.add(k);
      toAdd.push({ ...journalBookFromMonthlyEntry(entry), updatedAt: Date.now() });
    }
    if (toAdd.length === 0) return 0;
    await db.putBooks(toAdd);
    const books = sortBooks(get().books.concat(toAdd));
    set({ books, currentBookId: get().currentBookId ?? books[0]?.id ?? null });
    return toAdd.length;
  },

  async removeBook(id) {
    await db.deleteBooks([id]);
    const books = get().books.filter((b) => b.id !== id);
    set({ books, currentBookId: get().currentBookId === id ? books[0]?.id ?? null : get().currentBookId });
  },

  async clearAll() {
    await db.clearAll();
    set({ books: [], progress: {}, currentBookId: null });
  },
}));
