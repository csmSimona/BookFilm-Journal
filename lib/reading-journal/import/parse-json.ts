import { cleanRichText } from "../text";
import { doubanLinkFromIsbn } from "./normalize";
import type { RawInput } from "./normalize";

/**
 * JSON 解析（仅支持一种格式）：
 * books[] 每项含 book_id / title / author / publisher / read_status /
 * finished_local_date / book_info(summary, score) / highlights[]（书摘+想法）。
 * 摊平成与 Excel 一致的行结构后交给 normalizeBooks。
 */

interface Highlight {
  content?: unknown;
  idea?: unknown;
  note_id?: unknown;
  created_at?: unknown;
  position?: unknown;
  position_unit?: unknown;
}

interface RawBook {
  book_id?: unknown;
  title?: unknown;
  author?: unknown;
  publisher?: unknown;
  read_status?: unknown;
  finished_local_date?: unknown;
  finished_at?: unknown;
  book_info?: { summary?: unknown; score?: unknown; author?: unknown; publisher?: unknown; isbn?: unknown } | null;
  highlights?: unknown;
}

/** read_status → 手账 status */
function mapStatus(v: unknown): string {
  const s = String(v ?? "").trim().toLowerCase();
  if (s === "finished" || s === "read") return "read";
  if (s === "reading" || s === "在读") return "reading";
  return "to-read";
}

/** score（5 星制 ×10，如 50=5 星）→ 10 分制评分 */
function scoreToRating(v: unknown): number | null {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round((n / 5) * 10) / 10;
}

/** pagination 单位的定位（如 "#86"）→ 页码；其余单位（Kindle position 等）返回 null */
function pageFromPosition(h: Highlight): number | null {
  if (String(h.position_unit ?? "").trim() !== "pagination") return null;
  const m = /(\d+)/.exec(String(h.position ?? ""));
  return m ? Number(m[1]) : null;
}

/** 解析 JSON：摊平成与 Excel 一致的行结构 */
export function parseJson(text: string): RawInput {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("JSON 格式不合法，请检查逗号、引号是否完整");
  }
  const books = (data as { books?: unknown })?.books;
  if (!Array.isArray(books)) {
    throw new Error('JSON 顶层应包含 books 数组，形如 { "books": [ ... ] }');
  }
  const bookRows: Record<string, unknown>[] = [];
  const noteRows: Record<string, unknown>[] = [];

  books.forEach((raw0, bi) => {
    const raw = raw0 as RawBook;
    const id = String(raw.book_id ?? "").trim() || `book-import-${Date.now()}-${bi}`;
    const info = raw.book_info ?? {};
    const title = String(raw.title ?? "").trim();
    if (!title) {
      throw new Error(`books[${bi}] 缺少 title 字段，无法识别为书籍`);
    }
    bookRows.push({
      id,
      title,
      author: String(raw.author ?? info.author ?? "").trim(),
      publisher: String(raw.publisher ?? info.publisher ?? "").trim(),
      description: cleanRichText(info.summary),
      rating: scoreToRating(info.score),
      status: mapStatus(raw.read_status),
      finishDate: String(raw.finished_local_date ?? raw.finished_at ?? "").trim(),
      // 纸间书摘不含豆瓣地址，用 ISBN 生成豆瓣搜索链接；无 ISBN 则不展示
      doubanUrl: doubanLinkFromIsbn(String(info.isbn ?? "").trim() || null),
    });
    const highlights = Array.isArray(raw.highlights) ? (raw.highlights as Highlight[]) : [];
    highlights.forEach((h, ni) => {
      const content = cleanRichText(h.content);
      const idea = cleanRichText(h.idea);
      if (!content && !idea) return;
      noteRows.push({
        bookId: id,
        id: String(h.note_id ?? "").trim() || `${id}-n${ni}`,
        quoteContent: content,
        thoughtContent: idea,
        pageNumber: pageFromPosition(h),
        createdAt: String(h.created_at ?? "").trim(),
      });
    });
  });

  return { books: bookRows, notes: noteRows, bookSheet: "books[]", noteSheet: "highlights[]" };
}
