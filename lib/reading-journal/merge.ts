import type { JournalDoc, SingleWorkMeta, Work } from "@/lib/types";
import type { ImportedEntry } from "@/lib/laketable";
import type { JournalBook } from "./types";
import { bookYear } from "./paginate";
import { normalizeDate, doubanLinkFromIsbn } from "./import/normalize";

/**
 * 数据集成：书影音月度记录（useJournalStore）× 阅读手账导入数据（IndexedDB）。
 * 通过书名（归一化后）对照：
 * - 书籍级重复字段（书名/作者/封面/评分/出版社/日期/书评短评）不一致时，以月度记录为准；
 * - 书摘（notes）永远以阅读手账导入数据为准；
 * - 仅存在于月度记录的书也会进入手账（无书摘，短评作为书评展示）。
 */

/** 书名对照键：去空白 + 小写 */
export function titleKey(title: string): string {
  return title.replace(/\s+/g, "").toLowerCase();
}

/** 月度记录 5 分制 → 手账 10 分制（4.5 → 9，5 → 10）；无效值返回 null */
/** 月度评分已是 10 分制，仅做范围收敛（1~10 取整）。 */
function ratingTo10(rating: number | undefined | null): number | null {
  if (rating == null || !Number.isFinite(rating) || rating <= 0) return null;
  return Math.max(1, Math.min(10, Math.round(rating)));
}

/**
 * 读完日期补全年份：laketable 导入的 readEnd 是「MM.DD」格式（无年份），
 * 直接用作 finishDate 会让 bookYear 解析失败、目录分组与排序错乱。
 * 「MM.DD」→ 以 docKey（YYYY-MM）补全年月；完整日期透传；其余走 normalizeDate 兜底。
 */
function fullFinishDate(readEnd: string | undefined, docKey: string): string {
  const s = (readEnd ?? "").trim();
  if (!s) return `${docKey}-01`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = /^(\d{1,2})[.月/-](\d{1,2})日?$/.exec(s);
  if (m) {
    const [, mo, d] = m;
    // docKey 是「YYYY-MM」，取年份与 readEnd 的月.日拼成完整日期
    return `${docKey.slice(0, 4)}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  return normalizeDate(s) || `${docKey}-01`;
}

/** 年份升序（从早到晚），同年按 finishDate 升序；无日期「未分类」由目录侧固定在最后 */
export function sortBooks(list: JournalBook[]): JournalBook[] {
  return [...list].sort((a, b) => {
    const ya = bookYear(a) ?? 0;
    const yb = bookYear(b) ?? 0;
    if (ya !== yb) return ya - yb;
    return (a.finishDate || a.startDate || "").localeCompare(b.finishDate || b.startDate || "");
  });
}

/** 展示/装订顺序：asc 旧→新（默认，即 sortBooks 结果）；desc 新→旧（「未分类」仍固定最后） */
export type TocOrder = "asc" | "desc";

/**
 * 按 order 返回展示顺序的书籍列表。输入应为 sortBooks 过的升序列表。
 * desc：年份倒序、同年按读完日期倒序（最近读完在前）；无日期书始终排在最后（与目录分组一致）。
 */
export function orderBooks(list: JournalBook[], order: TocOrder): JournalBook[] {
  if (order === "asc") return list;
  return [...list].sort((a, b) => {
    const ya = bookYear(a);
    const yb = bookYear(b);
    if (ya == null && yb == null) return 0;
    if (ya == null) return 1;
    if (yb == null) return -1;
    if (ya !== yb) return yb - ya;
    return (b.finishDate || b.startDate || "").localeCompare(a.finishDate || a.startDate || "");
  });
}

/** 从一条月度记录构造手账书籍（无书摘；短评作为书评） */
function monthlyBookFromWork(
  work: Omit<Work, "id">,
  docKey: string,
  meta?: SingleWorkMeta,
  id = "",
): JournalBook {
  const review = (meta?.review ?? "").trim() || (work.note ?? "").trim();
  return {
    id: id || `monthly-${work.title}`,
    title: work.title,
    author: work.creator ?? "",
    publisher: meta?.publisher ?? "",
    coverUrl: work.cover ?? "",
    description: "",
    // 豆瓣链接：laketable「简介」列自带优先，否则用单本海报 ISBN 生成搜索链接
    doubanUrl: (work.douban ?? "").trim() || doubanLinkFromIsbn(meta?.isbn),
    rating: ratingTo10(work.rating),
    status: "read",
    startDate: normalizeDate(meta?.readStart ?? "") || "",
    finishDate: fullFinishDate(meta?.readEnd, docKey),
    reviewContent: review,
    notes: [],
    updatedAt: 0,
  };
}

/**
 * 由一条 .laketable 导入条目构造手账书籍（供「月度导入同步手账库」使用）。
 * id 取 `monthly-entry-<year>-<month>-<titleKey>`，同一作品跨月重复导入时
 * 由调用方按 titleKey 去重，不会重复入库。
 */
export function journalBookFromMonthlyEntry(entry: ImportedEntry): JournalBook {
  const docKey = `${entry.year}-${String(entry.month).padStart(2, "0")}`;
  const key = titleKey(entry.work.title);
  const id = `monthly-entry-${docKey}-${key || entry.work.title}`;
  return monthlyBookFromWork(entry.work, docKey, entry.meta, id);
}

/** 手账导入书籍回填月度记录的候选条目（预览阶段展示，用户确认后写入）。 */
export interface BackfillItem {
  year: number;
  month: number;
  title: string;
  author: string;
  coverUrl: string;
  doubanUrl: string;
  /** 手账 1~10 分；null 表示未评分 */
  rating: number | null;
  publisher: string;
  startDate: string;
  finishDate: string;
  review: string;
}

/**
 * 计算手账导入书籍中可回填月度记录的条目：
 * - 必须有可识别的读完日期（按年月归档）；
 * - 月度记录中已存在同书（titleKey 对照，任意月份）则跳过，避免重复；
 * - 同一文件内重复书名只保留首条。
 */
export function buildBackfillItems(
  valid: JournalBook[],
  docs: Record<string, JournalDoc>,
): BackfillItem[] {
  const monthlyKeys = new Set<string>();
  for (const doc of Object.values(docs)) {
    for (const w of doc.books ?? []) {
      if (w.title?.trim()) monthlyKeys.add(titleKey(w.title));
    }
  }
  const items: BackfillItem[] = [];
  const seen = new Set<string>();
  for (const b of valid) {
    const k = titleKey(b.title);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    if (monthlyKeys.has(k)) continue;
    const ym = /^(\d{4})-(\d{2})/.exec(b.finishDate);
    if (!ym) continue;
    items.push({
      year: Number(ym[1]),
      month: Number(ym[2]),
      title: b.title,
      author: b.author,
      coverUrl: b.coverUrl,
      doubanUrl: b.doubanUrl,
      rating: b.rating,
      publisher: b.publisher,
      startDate: b.startDate,
      finishDate: b.finishDate,
      review: b.reviewContent,
    });
  }
  return items;
}

/** 书摘内容键：原文 + 想法去空格，用于合并时的去重对照 */
function noteContentKey(note: { quoteContent: string; thoughtContent: string }): string {
  return `${note.quoteContent.replace(/\s+/g, "")}|${note.thoughtContent.replace(/\s+/g, "")}`;
}

/**
 * 合并重复书：保留库中已有记录（id / 书名 / 已有书摘不动），
 * 已有为空的字段用导入数据补齐（不覆盖已填内容），书摘按「原文+想法」内容去重后并入。
 */
export function mergeJournalBook(existing: JournalBook, incoming: JournalBook): JournalBook {
  const seen = new Set(existing.notes.map(noteContentKey));
  const addedNotes = incoming.notes.filter((n) => !seen.has(noteContentKey(n)));
  return {
    ...existing,
    author: existing.author || incoming.author,
    publisher: existing.publisher || incoming.publisher,
    coverUrl: existing.coverUrl || incoming.coverUrl,
    description: existing.description || incoming.description,
    doubanUrl: existing.doubanUrl || incoming.doubanUrl,
    rating: existing.rating ?? incoming.rating,
    status: existing.status || incoming.status,
    startDate: existing.startDate || incoming.startDate,
    finishDate: existing.finishDate || incoming.finishDate,
    reviewContent: existing.reviewContent || incoming.reviewContent,
    notes: addedNotes.length ? [...existing.notes, ...addedNotes] : existing.notes,
  };
}

/**
 * 合并两份书籍数据。
 * @param imported  阅读手账导入的书（含书摘）
 * @param docs      月度记录 docs（"YYYY-MM" → JournalDoc）
 * @param singleMetas 单本海报扩展信息（出版社/起止日期/完整书评），按 work.id 索引
 */
export function mergeBooks(
  imported: JournalBook[],
  docs: Record<string, JournalDoc>,
  singleMetas: Record<string, SingleWorkMeta> = {},
): JournalBook[] {
  // 月度记录侧：按书名归一化去重，同一本书出现在多个月份时保留最近一条
  const monthly = new Map<string, { work: Work; docKey: string; meta?: SingleWorkMeta }>();
  for (const key of Object.keys(docs).sort()) {
    for (const work of docs[key].books ?? []) {
      if (!work.title?.trim()) continue;
      monthly.set(titleKey(work.title), { work, docKey: key, meta: singleMetas[work.id] });
    }
  }

  const results: JournalBook[] = [];
  const matched = new Set<string>();

  for (const book of imported) {
    const key = titleKey(book.title);
    const hit = monthly.get(key);
    if (!hit) {
      results.push(book);
      continue;
    }
    matched.add(key);
    const { work, docKey, meta } = hit;
    // 书籍级字段：月度记录非空即覆盖（以月度记录为准）；书摘保留手账导入数据
    const monthlyReview = (meta?.review ?? "").trim() || (work.note ?? "").trim();
    results.push({
      ...book,
      title: work.title.trim() || book.title,
      author: work.creator?.trim() || book.author,
      coverUrl: work.cover?.trim() || book.coverUrl,
      publisher: meta?.publisher?.trim() || book.publisher,
      rating: ratingTo10(work.rating) ?? book.rating,
      startDate: normalizeDate(meta?.readStart) || book.startDate,
      finishDate: fullFinishDate(meta?.readEnd, docKey),
      reviewContent: monthlyReview || book.reviewContent,
      // 豆瓣链接：导入数据自带 > laketable「简介」列 > ISBN 搜索链接兜底；书摘保留手账导入数据
      doubanUrl: book.doubanUrl || (work.douban ?? "").trim() || doubanLinkFromIsbn(meta?.isbn),
      notes: book.notes,
    });
  }

  // 仅存在于月度记录的书：作为无书摘的条目进入手账
  for (const [key, { work, docKey, meta }] of monthly) {
    if (matched.has(key)) continue;
    results.push(monthlyBookFromWork(work, docKey, meta, `monthly-${work.id}`));
  }

  return sortBooks(results);
}
