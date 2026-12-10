/**
 * 阅读手账数据导出（与导入模板同格式，可往返导入）：
 * - Excel：Books + Notes 双工作表，列结构与 import/template.ts 完全一致
 * - JSON：纸间书摘导入格式（books[] 内嵌 highlights[]，score 为 5 星制 ×10）
 * 两种格式均支持再次通过「导入读书数据」向导导回。
 */

import * as XLSX from "xlsx";
import type { JournalBook } from "./types";
import { BOOK_COLUMNS, NOTE_COLUMNS } from "./import/template";

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** 导出文件名时间戳，如 2026-12-10 */
const stamp = () => new Date().toISOString().slice(0, 10);

/** Books 行（列结构与导入模板一致；rating 10 分制数值，未评分留空） */
function bookRows(books: JournalBook[]) {
  return books.map((b) => ({
    id: b.id,
    title: b.title,
    author: b.author,
    publisher: b.publisher,
    coverUrl: b.coverUrl,
    description: b.description,
    doubanUrl: b.doubanUrl,
    rating: b.rating ?? "",
    status: b.status,
    startDate: b.startDate,
    finishDate: b.finishDate,
    reviewContent: b.reviewContent,
  }));
}

/** Notes 行（pageNumber 无页码留空） */
function noteRows(books: JournalBook[]) {
  return books.flatMap((b) =>
    b.notes.map((n) => ({
      id: n.id,
      bookId: n.bookId,
      quoteContent: n.quoteContent,
      pageNumber: n.pageNumber ?? "",
      thoughtContent: n.thoughtContent,
      createdAt: n.createdAt,
    })),
  );
}

/** 构建 Excel 二进制（Books + Notes 双 Sheet） */
export function buildBooksXlsx(books: JournalBook[]): ArrayBuffer {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(bookRows(books), { header: BOOK_COLUMNS }), "Books");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(noteRows(books), { header: NOTE_COLUMNS }), "Notes");
  return XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
}

/** 构建 JSON 字符串（纸间书摘导入格式；score = 5 星制 ×10，rating 9 → 45；read → finished） */
export function buildBooksJson(books: JournalBook[]): string {
  const data = {
    exported_at: new Date().toISOString(),
    source: "阅读手账",
    book_count: books.length,
    total_note_count: books.reduce((s, b) => s + b.notes.length, 0),
    books: books.map((b) => ({
      book_id: b.id,
      title: b.title,
      author: b.author,
      publisher: b.publisher,
      read_status: b.status === "read" ? "finished" : b.status || "to-read",
      finished_local_date: b.finishDate || b.startDate || "",
      finished_at: b.finishDate ? `${b.finishDate}T00:00:00Z` : "",
      book_info: {
        summary: b.description,
        score: b.rating != null ? Math.round(b.rating * 5) : 0,
        isbn: "",
        publication_date: "",
      },
      note_count: b.notes.length,
      highlights: b.notes.map((n) => ({
        book_id: b.id,
        book_title: b.title,
        content: n.quoteContent,
        created_at: n.createdAt || (b.finishDate ? `${b.finishDate}T00:00:00Z` : ""),
        note_id: n.id,
        idea: n.thoughtContent,
        position: n.pageNumber ? `#${n.pageNumber}` : "",
        position_unit: "pagination",
        tags: [] as string[],
      })),
    })),
  };
  return JSON.stringify(data, null, 2);
}

/** 浏览器端下载 Excel（阅读手账-日期.xlsx） */
export function downloadBooksExcel(books: JournalBook[]): void {
  saveBlob(
    new Blob([buildBooksXlsx(books)], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `阅读手账-${stamp()}.xlsx`,
  );
}

/** 浏览器端下载 JSON（阅读手账-日期.json） */
export function downloadBooksJson(books: JournalBook[]): void {
  saveBlob(new Blob([buildBooksJson(books)], { type: "application/json" }), `阅读手账-${stamp()}.json`);
}
