import * as XLSX from "xlsx";
import type { RawInput } from "./normalize";

/** 解析 Excel：必须含 Books 工作表，Notes 可选；cellDates 让日期序列号转成 Date */
export function parseExcel(buffer: ArrayBuffer): RawInput {
  const wb = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheetName = wb.SheetNames.find((n) => n.toLowerCase() === "books");
  const booksSheet = sheetName ? wb.Sheets[sheetName] : undefined;
  if (!booksSheet) {
    throw new Error("Excel 中缺少名为 Books 的工作表（模板下载后按表头填写即可）");
  }
  const notesName = wb.SheetNames.find((n) => n.toLowerCase() === "notes");
  const notesSheet = notesName ? wb.Sheets[notesName] : undefined;
  return {
    books: XLSX.utils.sheet_to_json<Record<string, unknown>>(booksSheet, { defval: "" }),
    notes: notesSheet ? XLSX.utils.sheet_to_json<Record<string, unknown>>(notesSheet, { defval: "" }) : [],
    bookSheet: sheetName ?? "Books",
    noteSheet: notesName ?? "Notes",
  };
}
