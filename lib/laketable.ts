import type { Category, Work } from "./types";

/** A single record parsed out of a .laketable file, ready to be archived by month. */
export interface ImportedEntry {
  year: number;
  month: number;
  category: Category;
  work: Omit<Work, "id">;
}

export interface LakeParseResult {
  kind: Category;
  entries: ImportedEntry[];
  /** Records that could not be archived (missing title or date). */
  skipped: number;
}

interface LakeColumn {
  id: string;
  name: string;
  type: string;
}

const FIELD_MAP = {
  books: { title: "书名", creator: "作者", date: "读完日期", note: "书评" },
  films: { title: "电影名", creator: "导演", date: "观影日期", note: "影评" },
} as const;

/**
 * Parses a Lark Base (.laketable) export. The file is JSON with column
 * definitions in sheet[0].columns and per-record field values keyed by column
 * id inside records[].data (a JSON string).
 */
export function parseLaketable(text: string): LakeParseResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("文件不是有效的 JSON");
  }
  const root = json as {
    format?: string;
    records?: { data?: string | Record<string, { value?: unknown }> }[];
    sheet?: { columns?: LakeColumn[] }[];
  };
  if (root?.format !== "laketable" || !Array.isArray(root.records)) {
    throw new Error("不是有效的 .laketable 导出文件");
  }
  const columns = root.sheet?.[0]?.columns ?? [];
  const names = new Set(columns.map((c) => c.name));
  const kind: Category = names.has(FIELD_MAP.books.title)
    ? "books"
    : names.has(FIELD_MAP.films.title)
      ? "films"
      : (() => {
          throw new Error("未识别的表格：需要「书名」或「电影名」列");
        })();
  const fields = FIELD_MAP[kind as "books" | "films"];

  const entries: ImportedEntry[] = [];
  let skipped = 0;

  for (const record of root.records) {
    try {
      const data = typeof record.data === "string" ? JSON.parse(record.data) : record.data;
      const get = (name: string): any => {
        const col = columns.find((c) => c.name === name);
        return col ? data?.[col.id]?.value : undefined;
      };

      const title = String(get(fields.title) ?? "").trim();
      const dateText = get(fields.date)?.text as string | undefined;
      const match = dateText?.match(/^(\d{4})-(\d{1,2})/);
      if (!title || !match) {
        skipped++;
        continue;
      }
      const month = Number(match[2]);
      if (month < 1 || month > 12) {
        skipped++;
        continue;
      }

      const coverVal = get("封面");
      const cover = Array.isArray(coverVal) ? String(coverVal[0]?.src ?? "") : "";

      const ratingRaw = get("评分");
      const parsed =
        ratingRaw === undefined || ratingRaw === null || ratingRaw === ""
          ? undefined
          : Math.round(parseFloat(String(ratingRaw)) * 2) / 2;
      const rating =
        parsed !== undefined && Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;

      entries.push({
        year: Number(match[1]),
        month,
        category: kind,
        work: {
          title,
          creator: String(get(fields.creator) ?? "").trim(),
          year: "",
          rating,
          note: String(get(fields.note) ?? "").trim(),
          cover,
        },
      });
    } catch {
      skipped++;
    }
  }

  return { kind, entries, skipped };
}
