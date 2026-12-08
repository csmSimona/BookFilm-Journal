import type { Category, Work } from "./types";
import type { SingleWorkMeta } from "./types";

/** A single record parsed out of a .laketable file, ready to be archived by month. */
export interface ImportedEntry {
  year: number;
  month: number;
  category: Category;
  work: Omit<Work, "id">;
  /** 单本海报补充信息（制片国家 / 类型 / 观影日期等），导入时写入 singleMetas。 */
  meta?: Partial<SingleWorkMeta>;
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
  /** 选择类列的选项定义：单元格存选项 id，文本在此。 */
  options?: { id?: string; value?: string; text?: string }[];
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
      const dateVal = get(fields.date);
      const dateText = dateVal?.text as string | undefined;
      const match = dateText?.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/);
      if (!title || !match) {
        skipped++;
        continue;
      }
      const month = Number(match[2]);
      if (month < 1 || month > 12) {
        skipped++;
        continue;
      }

      /** 列值统一转文本：字符串 / { text } / 数组首项均兼容。 */
      const toText = (v: any): string => {
        if (v === undefined || v === null) return "";
        if (typeof v === "string") return v.trim();
        if (Array.isArray(v)) return toText(v[0]);
        if (typeof v === "object" && typeof v.text === "string") return v.text.trim();
        return String(v).trim();
      };
      /** 按关键词模糊匹配列名取值（如「制片国家/地区」「类型」）。
       *  multiSelect / select 列的单元格存的是选项 id，需从列定义的 options 映射回文本。 */
      const getByKeyword = (...keywords: string[]): any => {
        const col = columns.find((c) => keywords.some((k) => c.name.includes(k)));
        if (!col) return undefined;
        const raw = data?.[col.id]?.value;
        const options: { id?: string; value?: string; text?: string }[] = col.options ?? [];
        const byId = new Map(options.map((o) => [o.id, o.value ?? o.text ?? ""]));
        const toLabel = (v: any): string => {
          if (typeof v === "string") return byId.get(v) ?? v;
          if (v && typeof v === "object") {
            if (typeof v.value === "string") return v.value;
            if (typeof v.text === "string") return v.text;
          }
          return String(v ?? "");
        };
        if (col.type === "multiSelect" || col.type === "select") {
          const list = Array.isArray(raw)
            ? raw.map(toLabel).filter(Boolean)
            : raw !== undefined && raw !== null && raw !== ""
              ? [toLabel(raw)]
              : [];
          return list.join(" / ");
        }
        return raw;
      };

      const coverVal = get("封面");
      // 封面列可能是附件数组（取 src）或直接的图片 URL 字符串
      const coverSrc = Array.isArray(coverVal) ? coverVal[0]?.src : coverVal;
      const cover =
        typeof coverSrc === "string"
          ? coverSrc.trim()
          : coverSrc && typeof coverSrc === "object" && "src" in coverSrc
            ? String((coverSrc as { src?: unknown }).src ?? "").trim()
            : "";

      const ratingRaw = get("评分");
      // 「评分」列源数据为 5 分制（0.5 步进），存储体系统一为 10 分制：导入时 ×2
      const star5 =
        ratingRaw === undefined || ratingRaw === null || ratingRaw === ""
          ? undefined
          : Math.round(parseFloat(String(ratingRaw)) * 2) / 2;
      const rating =
        star5 !== undefined && Number.isFinite(star5) && star5 > 0
          ? Math.max(1, Math.min(10, star5 * 2))
          : undefined;

      // 「简介」列（link 类型）存的是豆瓣链接，值形如 { name, src, icon } 或字符串
      const linkVal = getByKeyword("简介");
      const linkSrc = Array.isArray(linkVal) ? linkVal[0]?.src : linkVal;
      const douban =
        typeof linkSrc === "string"
          ? linkSrc.trim()
          : linkSrc && typeof linkSrc === "object" && "src" in linkSrc
            ? String((linkSrc as { src?: unknown }).src ?? "").trim()
            : "";

      // 单本海报补充信息：观影日期（MM.DD）、制片国家/地区、类型；书籍读完日期（MM.DD）
      let meta: Partial<SingleWorkMeta> | undefined;
      if (kind === "films") {
        const watchDate = match[3]
          ? `${String(month).padStart(2, "0")}.${String(Number(match[3])).padStart(2, "0")}`
          : String(month).padStart(2, "0");
        const country = toText(getByKeyword("国家", "地区"));
        const genre = toText(getByKeyword("类型"));
        meta = {
          watchDate,
          ...(country ? { country } : {}),
          ...(genre ? { genre } : {}),
        };
      } else if (match[3]) {
        // 书籍：读完日期仅展示月.日（如 11.20）
        meta = { readEnd: `${String(month).padStart(2, "0")}.${String(Number(match[3])).padStart(2, "0")}` };
      }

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
