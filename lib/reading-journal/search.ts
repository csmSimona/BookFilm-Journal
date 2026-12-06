import type { JournalBook } from "./types";

/**
 * 全局搜索：书名/作者/出版社/简介（BOOKS）、书摘（QUOTES）、
 * 阅读想法（THOUGHTS）、书评（REVIEWS）。
 * 中文直接匹配，英文不区分大小写；结果带命中片段与跳转所需的 PageSpec id。
 */

export type SearchResultType = "book" | "quote" | "thought" | "review";

export interface SearchResult {
  bookId: string;
  bookTitle: string;
  coverUrl: string;
  type: SearchResultType;
  /** 命中片段（含前后文与省略号） */
  snippet: string;
  /** 待高亮的关键词（原文形态可能不同，按小写匹配） */
  matchText: string;
  /** 对应 PageSpec.id，App 反查页码后 turnToPage */
  specId: string;
  /** 书摘的书籍页码（原书 P.x，可能为空） */
  pageNumber: number | null;
}

const contains = (s: string, q: string) => s.toLowerCase().includes(q);

/** 取关键词附近的片段（前后各约 28 字） */
function snippet(text: string, q: string, radius = 28): string {
  const idx = text.toLowerCase().indexOf(q);
  const start = Math.max(0, idx - radius);
  const end = Math.min(text.length, idx + q.length + radius);
  return (start > 0 ? "…" : "") + text.slice(start, end) + (end < text.length ? "…" : "");
}

export function searchBooks(books: JournalBook[], rawQuery: string, limit = 30): SearchResult[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];
  const results: SearchResult[] = [];

  for (const book of books) {
    // BOOKS：书名 / 作者 / 出版社 / 简介
    const bookHit =
      [book.title, book.author, book.publisher, book.description].find((f) => contains(f, q)) ?? null;
    if (bookHit) {
      results.push({
        bookId: book.id,
        bookTitle: book.title,
        coverUrl: book.coverUrl,
        type: "book",
        snippet: snippet(bookHit, q),
        matchText: q,
        specId: "info",
        pageNumber: null,
      });
    }

    // QUOTES / THOUGHTS
    for (const note of book.notes) {
      if (contains(note.quoteContent, q)) {
        results.push({
          bookId: book.id,
          bookTitle: book.title,
          coverUrl: book.coverUrl,
          type: "quote",
          snippet: snippet(note.quoteContent, q),
          matchText: q,
          specId: `note-${note.id}`,
          pageNumber: note.pageNumber,
        });
      }
      if (contains(note.thoughtContent, q)) {
        results.push({
          bookId: book.id,
          bookTitle: book.title,
          coverUrl: book.coverUrl,
          type: "thought",
          snippet: snippet(note.thoughtContent, q),
          matchText: q,
          specId: `note-${note.id}`,
          pageNumber: note.pageNumber,
        });
      }
    }

    // REVIEWS
    if (contains(book.reviewContent, q)) {
      results.push({
        bookId: book.id,
        bookTitle: book.title,
        coverUrl: book.coverUrl,
        type: "review",
        snippet: snippet(book.reviewContent, q),
        matchText: q,
        specId: "review-0",
        pageNumber: null,
      });
    }
  }

  return results.slice(0, limit);
}
