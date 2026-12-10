import * as XLSX from "xlsx";
import type { LakeParseResult, ImportedEntry } from "./laketable";
import type { SingleWorkMeta } from "./types";

/**
 * 月度记录 xlsx 导入解析：语雀多维表格导出的 Excel（阅读 / 观影）。
 * 列结构与语雀导出文件一致（lib/monthly-template.ts 生成的模板同构），
 * 自动按表头识别阅读 / 观影，输出与 parseLaketable 相同的 ImportedEntry，
 * 复用 importEntries 的按年月归档逻辑。
 *
 * 评分列源数据为 5 分制（0.5 步进），存储体系统一为 10 分制：导入时 ×2；
 * 「封面」列在 Excel 导出中多为附件文件名（非 URL），无法展示，自动留空。
 */

const FILM_FIELDS = { title: "电影名", creator: "导演", date: "观影日期", note: "影评" } as const;
const BOOK_FIELDS = { title: "书名", creator: "作者", date: "读完日期", note: "书评" } as const;

/** 单元格统一转文本（raw:false 下均为格式化字符串；兼容数字 / { text } 富文本对象）。 */
function cellText(v: unknown): string {
  if (v === undefined || v === null) return "";
  if (typeof v === "string") return v.trim();
  if (typeof v === "number") return String(v);
  if (typeof v === "object" && "text" in (v as Record<string, unknown>)) {
    return String((v as { text?: unknown }).text ?? "").trim();
  }
  return String(v).trim();
}

/** 只在值确实是 http(s) URL 时保留（Excel 导出的封面列常是附件文件名，需丢弃）。 */
function urlText(v: unknown): string {
  const text = cellText(v);
  return /^https?:\/\//i.test(text) ? text : "";
}

/** 归一化日期文本并解析年/月/日：兼容 2019-01-01、2019/1/1、2019年1月1日、2019.1.1 等。 */
function parseDate(text: string): { year: number; month: number; day?: number } | null {
  const norm = text
    .replace(/[/.]/g, "-")
    .replace(/年/g, "-")
    .replace(/月/g, "-")
    .replace(/日/g, "")
    .trim();
  const m = norm.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = m[3] ? Number(m[3]) : undefined;
  if (
    year < 1900 ||
    year > 2100 ||
    month < 1 ||
    month > 12 ||
    (day !== undefined && (day < 1 || day > 31))
  ) {
    return null;
  }
  return { year, month, day };
}

/** 评分 → 10 分制：源数据 5 分制（0.5 步进）×2；>5.5 视为已是 10 分制。 */
function parseRating(v: unknown): number | undefined {
  const raw = parseFloat(cellText(v));
  if (!Number.isFinite(raw) || raw <= 0) return undefined;
  const rating = raw > 5.5 ? Math.round(raw) : Math.round(raw * 2) / 2 * 2;
  return Math.max(1, Math.min(10, rating));
}

/** MM.DD 形式的展示日期（如 03.21）；无日则只留月（如 03）。 */
function monthDotDay(month: number, day?: number): string {
  const mm = String(month).padStart(2, "0");
  return day ? `${mm}.${String(day).padStart(2, "0")}` : mm;
}

/**
 * 解析语雀多维表格导出的 xlsx（阅读 / 观影）。
 * 与 parseLaketable 相同的返回结构与跳过规则：缺标题或日期的行计入 skipped。
 */
export function parseMonthlyExcel(data: ArrayBuffer | Uint8Array): LakeParseResult {
  let wb: XLSX.WorkBook;
  try {
    wb = XLSX.read(data, { type: "array" });
  } catch {
    throw new Error("文件不是有效的 xlsx 表格");
  }
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = ws
    ? XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: "", raw: false })
    : [];
  if (rows.length === 0) {
    throw new Error("表格中没有记录");
  }

  // 表头识别：以首个数据行的列名判断阅读 / 观影
  const header = Object.keys(rows[0]);
  const isFilm =
    header.includes(FILM_FIELDS.title) && header.includes(FILM_FIELDS.date);
  const isBook = header.includes(BOOK_FIELDS.title) && header.includes(BOOK_FIELDS.date);
  if (!isFilm && !isBook) {
    throw new Error("未识别的表格：需要「书名」或「电影名」列");
  }
  const kind = isFilm ? ("films" as const) : ("books" as const);
  const fields = isFilm ? FILM_FIELDS : BOOK_FIELDS;

  /** 取列值：先精确匹配列名，再按关键词模糊匹配（如「制片国家/地区」）。 */
  const get = (row: Record<string, unknown>, ...keys: string[]): unknown => {
    const exact = header.find((h) => keys.includes(h));
    if (exact !== undefined) return row[exact];
    const fuzzy = header.find((h) => keys.some((k) => h.includes(k)));
    return fuzzy !== undefined ? row[fuzzy] : undefined;
  };

  const entries: ImportedEntry[] = [];
  let skipped = 0;

  for (const row of rows) {
    try {
      const title = cellText(get(row, fields.title));
      const date = parseDate(cellText(get(row, fields.date)));
      if (!title || !date) {
        skipped++;
        continue;
      }

      const rating = parseRating(get(row, "评分"));
      const douban = urlText(get(row, "简介"));
      const cover = urlText(get(row, "封面"));

      // 单本海报补充信息：观影日期（MM.DD）、制片国家/地区、类型；书籍读完日期（MM.DD）
      let meta: Partial<SingleWorkMeta> | undefined;
      if (kind === "films") {
        const country = cellText(get(row, "制片国家/地区", "国家", "地区"));
        const genre = cellText(get(row, "类型"));
        meta = {
          watchDate: monthDotDay(date.month, date.day),
          ...(country ? { country } : {}),
          ...(genre ? { genre } : {}),
        };
      } else if (date.day) {
        meta = { readEnd: monthDotDay(date.month, date.day) };
      }

      entries.push({
        year: date.year,
        month: date.month,
        category: kind,
        work: {
          title,
          creator: cellText(get(row, fields.creator)),
          year: "",
          rating,
          note: cellText(get(row, fields.note)),
          cover,
          douban,
        },
        meta,
      });
    } catch {
      skipped++;
    }
  }

  return { kind, entries, skipped };
}
