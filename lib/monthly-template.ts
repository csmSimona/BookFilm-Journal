import * as XLSX from "xlsx";

/**
 * 月度记录导入模板下载：xlsx / laketable 两种格式 × 阅读 / 观影两类。
 * 列结构与语雀多维表格导出的文件完全一致——语雀的真实导出（xlsx 或
 * .laketable）可直接导入，模板用于手工填写后导入。
 */

/** 与语雀「总阅读详细记录」导出一致的列 */
const READING_COLUMNS = [
  "书名", "作者", "封面", "简介", "读完日期", "评分", "书评", "类型", "阅读年份",
];
/** 与语雀「总观影详细记录」导出一致的列 */
const WATCHING_COLUMNS = [
  "电影名", "观影日期", "封面", "导演", "制片国家/地区", "简介", "评分", "影评", "类型", "观影年份",
];

const READING_SAMPLE = [
  {
    书名: "示例书名",
    作者: "示例作者",
    封面: "https://example.com/cover.jpg",
    简介: "https://book.douban.com/subject/00000000/",
    读完日期: "2026-03-21",
    评分: 4.5,
    书评: "读完这本书的整体感受，可留空。",
    类型: "文学,小说",
    阅读年份: 2026,
  },
];
const WATCHING_SAMPLE = [
  {
    电影名: "示例电影名",
    观影日期: "2026-03-21",
    封面: "https://example.com/cover.jpg",
    导演: "示例导演",
    "制片国家/地区": "中国大陆",
    简介: "https://movie.douban.com/subject/00000000/",
    评分: 4,
    影评: "一句话影评，可留空。",
    类型: "剧情",
    观影年份: 2026,
  },
];

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// === xlsx 模板 ===

function saveExcelTemplate(sample: Record<string, unknown>[], columns: string[], filename: string) {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(sample, { header: columns }),
    "Sheet",
  );
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  saveBlob(
    new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    filename,
  );
}

/** 阅读记录导入模板（xlsx） */
export function downloadReadingExcelTemplate() {
  saveExcelTemplate(READING_SAMPLE, READING_COLUMNS, "monthly-reading-template.xlsx");
}

/** 观影记录导入模板（xlsx） */
export function downloadWatchingExcelTemplate() {
  saveExcelTemplate(WATCHING_SAMPLE, WATCHING_COLUMNS, "monthly-watching-template.xlsx");
}

// === laketable 模板 ===

/** 语雀 .laketable 导出同构的最小 JSON（columns + records，可直接导入本应用）。 */
interface LakeColumn {
  name: string;
  type: string;
  id: string;
  options?: { id: string; value: string }[];
  config: Record<string, never>;
  enableAI: boolean;
  aiWritingType: string;
  aiPrompt: string;
  enableAutoAIGC: boolean;
}

function lakeId(): string {
  let id = "";
  for (let i = 0; i < 32; i++) {
    id += Math.floor(Math.random() * 16).toString(16);
  }
  return id;
}

function lakeColumn(name: string, type: string): LakeColumn {
  return {
    name,
    type,
    id: lakeId(),
    options: [],
    config: {},
    enableAI: false,
    aiWritingType: "summary",
    aiPrompt: "",
    enableAutoAIGC: false,
  };
}

/** 列定义与语雀导出文件一致；记录值为解析器兼容的最小结构。 */
const TEMPLATE_COLUMNS: Record<"books" | "films", [string, string][]> = {
  books: [
    ["书名", "text"],
    ["作者", "input"],
    ["封面", "image"],
    ["简介", "link"],
    ["读完日期", "date"],
    ["评分", "rate"],
    ["书评", "text"],
    ["类型", "multiSelect"],
    ["阅读年份", "number"],
  ],
  films: [
    ["电影名", "text"],
    ["观影日期", "date"],
    ["封面", "image"],
    ["导演", "text"],
    ["制片国家/地区", "multiSelect"],
    ["简介", "link"],
    ["评分", "rate"],
    ["影评", "text"],
    ["类型", "multiSelect"],
    ["观影年份", "number"],
  ],
};

/** 模板示例行的单元格值（按列类型生成解析器可读的结构）。 */
function lakeCell(type: string, sample: unknown): unknown {
  if (type === "date") {
    const seconds = Math.floor(new Date(String(sample)).getTime() / 1000);
    return { seconds, text: String(sample) };
  }
  if (type === "image") {
    return [{ name: "cover.jpg", src: String(sample) }];
  }
  if (type === "link") {
    return { name: String(sample), src: String(sample), icon: "" };
  }
  if (type === "multiSelect") {
    return String(sample)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return String(sample);
}

function buildLaketable(kind: "books" | "films"): string {
  const columns = TEMPLATE_COLUMNS[kind].map(([name, type]) => lakeColumn(name, type));
  const sample: Record<string, unknown> =
    kind === "books" ? READING_SAMPLE[0] : WATCHING_SAMPLE[0];
  const data: Record<string, unknown> = {};
  for (const col of columns) {
    const value = sample[col.name];
    if (value !== undefined && value !== "") {
      data[col.id] = { value: lakeCell(col.type, value) };
    }
  }
  const now = new Date().toISOString();
  return JSON.stringify({
    format: "laketable",
    type: "Table",
    version: 1.4,
    larkJson: true,
    sheet: [{ columns }],
    records: [
      {
        uuid: lakeId(),
        doc_id: "",
        doc_type: "",
        sheet_id: "",
        user_id: 0,
        modifier_id: 0,
        created_at: now,
        updated_at: now,
        data: JSON.stringify(data),
      },
    ],
  });
}

/** 阅读记录导入模板（laketable） */
export function downloadReadingLaketableTemplate() {
  saveBlob(
    new Blob([buildLaketable("books")], { type: "application/json" }),
    "monthly-reading-template.laketable",
  );
}

/** 观影记录导入模板（laketable） */
export function downloadWatchingLaketableTemplate() {
  saveBlob(
    new Blob([buildLaketable("films")], { type: "application/json" }),
    "monthly-watching-template.laketable",
  );
}

/** Node 测试用：导出内部构造逻辑 */
export const _buildLaketable = buildLaketable;
export const _READING_SAMPLE = READING_SAMPLE;
export const _WATCHING_SAMPLE = WATCHING_SAMPLE;
