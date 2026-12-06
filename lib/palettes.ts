/**
 * 兼容出口：主题配色统一由 lib/theme.ts 管理（8 套 PosterTheme）。
 * PALETTES / PALETTE_LIST 现在直接从主题系统派生，旧引用无需改动。
 */
export { PALETTES, THEME_LIST as PALETTE_LIST, DEFAULT_THEME_ID, safePalette, withAlpha } from "./theme";

export const TEMPLATE_META = {
  edition: {
    name: "CLASSIC EDITION",
    cn: "经典杂志",
    code: "01",
    hint: "杂志拼图",
    layouts: [
      { id: "a", label: "单封拼图" },
      { id: "c", label: "双封拼图" },
      { id: "d", label: "三封拼图" },
      { id: "b", label: "等分栅格" },
    ],
  },
  collection: {
    name: "CLASSIC COLLECTION",
    cn: "经典收藏",
    code: "02",
    hint: "错落档案 · 封面为主",
    layouts: [
      { id: "a", label: "错落排列" },
      { id: "b", label: "对齐排列" },
    ],
  },
  notes: {
    name: "CLASSIC NOTES",
    cn: "经典手记",
    code: "03",
    hint: "文字优先 · 留白节奏",
    layouts: [
      { id: "a", label: "标准行距" },
      { id: "b", label: "紧凑排版" },
    ],
  },
  museum: {
    name: "MUSEUM ARCHIVE",
    cn: "博物馆档案",
    code: "04",
    hint: "博物馆展览目录 · 藏品标签",
    layouts: [
      { id: "a", label: "展厅网格" },
      { id: "b", label: "藏品目录" },
    ],
  },
  library: {
    name: "PRIVATE LIBRARY",
    cn: "私人图书馆",
    code: "05",
    hint: "书架陈列 · 封面与书脊",
    layouts: [{ id: "a", label: "书架陈列" }],
  },
  monthly: {
    name: "MONTHLY EDITION",
    cn: "独立月刊",
    code: "06",
    hint: "大字号月份 · 不对称网格",
    layouts: [
      { id: "a", label: "主视觉" },
      { id: "b", label: "目录页" },
    ],
  },
  gazette: {
    name: "CULTURE GAZETTE",
    cn: "文化公报",
    code: "07",
    hint: "多栏报纸 · 图文短评",
    layouts: [
      { id: "a", label: "三栏版面" },
      { id: "b", label: "头条版面" },
    ],
  },
  filmroll: {
    name: "FILM DIARY",
    cn: "胶片日记",
    code: "08",
    hint: "胶片画格 · 连续叙事",
    layouts: [
      { id: "a", label: "三格胶片" },
      { id: "b", label: "五格长卷" },
    ],
  },
  moodboard: {
    name: "MOODBOARD",
    cn: "情绪拼贴",
    code: "09",
    hint: "自由拼贴 · 跟随主题配色",
    layouts: [
      { id: "a", label: "自由拼贴" },
      { id: "b", label: "网格拼贴" },
    ],
  },
  puzzle: {
    name: "PUZZLE MONTH",
    cn: "实体拼图版",
    code: "10",
    hint: "真实拼图接口 · 每一片是一张作品封面",
    layouts: [
      { id: "puzzle-auto", label: "自动布局" },
      { id: "puzzle-scatter", label: "散落拼图" },
      { id: "3x3", label: "3 × 3" },
      { id: "3x4", label: "3 × 4" },
      { id: "4x4", label: "4 × 4" },
      { id: "4x5", label: "4 × 5" },
      { id: "5x5", label: "5 × 5" },
    ],
  },

  // —— Annual review series ——
  annual_review: {
    name: "ANNUAL CULTURE REVIEW",
    cn: "年度书影音回顾",
    code: "AR",
    hint: "全年文化档案 · 封面墙 + 大字数据",
    layouts: [
      { id: "a", label: "封面墙" },
      { id: "b", label: "头条版" },
    ],
  },
  reading_year: {
    name: "THE READING YEAR",
    cn: "年度阅读报告",
    code: "RY",
    hint: "书籍封面墙 · 统计数据 · 关键词",
    layouts: [
      { id: "a", label: "封面墙" },
      { id: "b", label: "精选封面墙" },
    ],
  },
  watching_year: {
    name: "THE WATCHING YEAR",
    cn: "年度观影报告",
    code: "WY",
    hint: "电影节海报墙 · 数据统计",
    layouts: [
      { id: "a", label: "海报墙" },
      { id: "b", label: "精选海报墙" },
    ],
  },
} as const;

export const TEMPLATE_GROUPS: {
  id: string;
  name: string;
  cn: string;
  ids: (keyof typeof TEMPLATE_META)[];
}[] = [
  { id: "classic", name: "CLASSIC", cn: "经典", ids: ["edition", "collection", "notes"] },
  { id: "archive", name: "ARCHIVE", cn: "档案", ids: ["museum", "library"] },
  { id: "editorial", name: "EDITORIAL", cn: "编辑", ids: ["monthly", "gazette"] },
  { id: "visual", name: "VISUAL", cn: "视觉", ids: ["filmroll", "moodboard", "puzzle"] },
  { id: "annual", name: "ANNUAL", cn: "年度", ids: ["annual_review", "reading_year", "watching_year"] },
];

// —— 单本作品海报模板（书籍 5 套 + 电影 5 套）——
import type { SingleTemplateId } from "./types";

type SingleTemplateMeta = {
  id: SingleTemplateId;
  name: string;
  cn: string;
  hint: string;
};

/** 全部书籍海报模板（3 套）。 */
export const SINGLE_BOOK_TEMPLATES: SingleTemplateMeta[] = [
  { id: "book_ticket", name: "TICKET ARCHIVE", cn: "票根收藏", hint: "邮票齿孔 · 出版档案 · 收藏票根" },
  { id: "book_editorial", name: "EDITORIAL", cn: "独立杂志", hint: "大字书名 · 杂志式书评" },
  { id: "book_archive", name: "ART ARCHIVE", cn: "美术馆档案", hint: "藏品装裱 · 展签说明牌" },
];

/** 全部电影海报模板（3 套）。 */
export const SINGLE_FILM_TEMPLATES: SingleTemplateMeta[] = [
  { id: "film_ticket", name: "CINEMA TICKET", cn: "电影票根", hint: "票根撕口 · 影院档案信息" },
  { id: "film_editorial", name: "MOVIE EDITORIAL", cn: "电影杂志", hint: "银幕刊头 · 电影节画册" },
  { id: "film_archive", name: "CINEMA ARCHIVE", cn: "电影档案", hint: "资料馆装裱 · 档案标签" },
];
