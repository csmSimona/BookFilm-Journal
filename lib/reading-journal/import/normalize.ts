import { duplicateKey } from "../paginate";
import type { ImportPreview, JournalBook, JournalNote } from "../types";

/**
 * 导入校验与标准化：Excel 行 / JSON 节点 → JournalBook。
 * 单行错误只收集提示、跳过该行，不中断整体导入。
 */

export type RawRow = Record<string, unknown>;

export interface RawInput {
  books: RawRow[];
  notes: RawRow[];
  /** 错误归属的来源描述（"Books" / "Notes" / "books[]"/"notes[]"） */
  bookSheet: string;
  noteSheet: string;
}

const str = (v: unknown): string => (v == null ? "" : String(v).trim());
const RATING_RE = /^\d+(\.\d+)?$/;

/** 日期 → yyyy-MM-dd；接受 Date 与常见字符串格式，失败返回空串 */
export function normalizeDate(v: unknown): string {
  if (v == null || v === "") return "";
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, "0")}-${String(v.getDate()).padStart(2, "0")}`;
  }
  const s = String(v).trim().replace(/[./年月]/g, "-").replace(/[日时分秒].*$/, "").replace(/-+/g, "-");
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (!m) return "";
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return "";
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** 大小写不敏感地取行字段（容忍表头写成 coverurl / CoverUrl） */
function field(row: RawRow, name: string): unknown {
  const key = Object.keys(row).find((k) => k.toLowerCase() === name.toLowerCase());
  return key == null ? undefined : row[key];
}

/**
 * 由 ISBN 构造豆瓣书籍搜索链接（落到豆瓣搜索页，通常首条即该书）。
 * 纸间书摘 JSON 与月度记录都不含豆瓣地址，但携带 ISBN；
 * 导入数据若自带 doubanUrl 则优先使用，不经过本函数。
 */
export function doubanLinkFromIsbn(isbn: string | number | null | undefined): string {
  const s = String(isbn ?? "").trim();
  if (!s) return "";
  return `https://book.douban.com/subject_search?search_text=${encodeURIComponent(s)}`;
}

function parseRating(v: unknown): { rating: number | null; error?: string } {
  const s = str(v);
  if (!s) return { rating: null };
  if (!RATING_RE.test(s)) return { rating: null, error: `评分「${s}」不是数字` };
  const n = Number(s);
  if (n < 1 || n > 10) return { rating: null, error: `评分 ${n} 超出 1~10 范围` };
  return { rating: Math.round(n * 10) / 10 };
}

function parsePageNumber(v: unknown): { page: number | null; error?: string } {
  const s = str(v);
  if (!s) return { page: null };
  const n = Number(s);
  if (!Number.isFinite(n) || n <= 0) return { page: null, error: `页码「${s}」不是有效数字` };
  return { page: Math.round(n) };
}

/**
 * 把原始行转换为标准化书籍数组，产出预览：
 * valid 全部合法书（含与库中重复的），errors 逐行错误，duplicates 与已有库重复的书。
 */
export function normalizeBooks(input: RawInput, existingBooks: JournalBook[]): ImportPreview {
  const errors: ImportPreview["errors"] = [];
  const idMap = new Map<string, JournalBook>(); // id → book（本文件内去重）
  const keyMap = new Map<string, JournalBook>(); // duplicateKey → book
  const valid: JournalBook[] = [];

  // ── 先收 Notes（挂到 books 的引用在后面完成）──
  const notesByBook = new Map<string, JournalNote[]>();
  const seenNoteIds = new Set<string>();
  input.notes.forEach((row, i) => {
    const rowNo = i + 2; // 表头占第 1 行
    const quote = str(field(row, "quoteContent"));
    const thought = str(field(row, "thoughtContent"));
    const bookId = str(field(row, "bookId"));
    const noteId = str(field(row, "id")) || `note-import-${Date.now()}-${i}`;
    if (!quote && !thought) {
      errors.push({ sheet: input.noteSheet, row: rowNo, message: "书摘与想法均为空，已跳过" });
      return;
    }
    if (!bookId) {
      errors.push({ sheet: input.noteSheet, row: rowNo, message: "缺少 bookId，无法关联书籍，已跳过" });
      return;
    }
    if (seenNoteIds.has(noteId)) {
      errors.push({ sheet: input.noteSheet, row: rowNo, message: `书摘 id「${noteId}」重复，已跳过` });
      return;
    }
    seenNoteIds.add(noteId);
    const { page, error } = parsePageNumber(field(row, "pageNumber"));
    if (error) errors.push({ sheet: input.noteSheet, row: rowNo, message: error + "，已忽略页码" });
    const note: JournalNote = {
      id: noteId,
      bookId,
      quoteContent: quote,
      pageNumber: page,
      thoughtContent: thought,
      createdAt: str(field(row, "createdAt")),
    };
    const list = notesByBook.get(bookId) ?? [];
    list.push(note);
    notesByBook.set(bookId, list);
  });

  // ── 处理 Books ──
  input.books.forEach((row, i) => {
    const rowNo = i + 2;
    const title = str(field(row, "title"));
    if (!title) {
      errors.push({ sheet: input.bookSheet, row: rowNo, message: "书名（title）为空，已跳过" });
      return;
    }
    const id = str(field(row, "id")) || `book-import-${Date.now()}-${i}`;
    if (idMap.has(id)) {
      errors.push({ sheet: input.bookSheet, row: rowNo, message: `书籍 id「${id}」重复，已跳过` });
      return;
    }
    const { rating, error: ratingError } = parseRating(field(row, "rating"));
    if (ratingError) errors.push({ sheet: input.bookSheet, row: rowNo, message: ratingError + "，按无评分处理" });
    const startDate = normalizeDate(field(row, "startDate"));
    const finishDate = normalizeDate(field(row, "finishDate"));
    if (startDate === "" && str(field(row, "startDate")) !== "") {
      errors.push({ sheet: input.bookSheet, row: rowNo, message: "开始日期格式无法识别，已忽略" });
    }
    if (finishDate === "" && str(field(row, "finishDate")) !== "") {
      errors.push({ sheet: input.bookSheet, row: rowNo, message: "读完日期格式无法识别，已忽略" });
    }
    const notes = notesByBook.get(id) ?? [];
    const book: JournalBook = {
      id,
      title,
      author: str(field(row, "author")),
      publisher: str(field(row, "publisher")),
      coverUrl: str(field(row, "coverUrl")),
      description: str(field(row, "description")),
      doubanUrl: str(field(row, "doubanUrl")),
      rating,
      status: str(field(row, "status")),
      startDate,
      finishDate,
      reviewContent: str(field(row, "reviewContent")),
      notes,
      updatedAt: 0,
    };
    valid.push(book);
    idMap.set(id, book);
    // 本文件内重复的书（同 title+author 出现两次）：前者保留，后者作为重复条目
    const key = duplicateKey(title, book.author);
    if (!keyMap.has(key)) keyMap.set(key, book);
  });

  // 孤儿书摘：bookId 指向本文件中不存在（或被跳过）的书
  const parsedIds = new Set(valid.map((b) => b.id));
  for (const [bookId, notes] of notesByBook) {
    if (!parsedIds.has(bookId)) {
      errors.push({
        sheet: input.noteSheet,
        row: 0,
        message: `${notes.length} 条书摘的 bookId「${bookId}」没有对应书籍，已跳过`,
      });
    }
  }

  const validUnique = valid.filter((b) => keyMap.get(duplicateKey(b.title, b.author)) === b);
  const duplicates = validUnique
    .map((incoming) => {
      const key = duplicateKey(incoming.title, incoming.author);
      const existing = existingBooks.find((b) => duplicateKey(b.title, b.author) === key);
      return existing ? { incoming, existing } : null;
    })
    .filter((x): x is { incoming: JournalBook; existing: JournalBook } => x !== null);

  return { valid: validUnique, errors, duplicates };
}
