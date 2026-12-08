export type Category = "books" | "films" | "music";

export type PeriodMode = "month" | "quarter" | "custom" | "year";

export interface PeriodInfo {
  mode: PeriodMode;
  isAggregate: boolean;
  /** Big numeral/digit block used by the NOTES template, e.g. "07", "Q3", "MAY–NOV". */
  big: string;
  /** Latin heading, e.g. "JULY", "QUARTER 3", "MAY–NOV · DEC". */
  en: string;
  /** Chinese heading, e.g. "七月", "第三季度", "五月–十一月、十二月". */
  cn: string;
  /** Latin month description, e.g. "JULY", "JUL · AUG · SEP", "MAY–NOV". */
  monthsEn: string;
  /** Chinese month description, e.g. "七月", "七月、八月、九月", "五月–十一月". */
  monthsCn: string;
  volLabel: string;
  yearLabel: string;
  rangeText: string;
  fileSlug: string;
}

export type TemplateId =
  | "museum"
  | "library"
  | "monthly"
  | "gazette"
  | "filmroll"
  | "moodboard"
  | "puzzle"
  | "edition"
  | "collection"
  | "notes"
  | "annual_review"
  | "reading_year"
  | "watching_year";
export type PaletteId =
  | "mist-forest"
  | "lavender"
  | "blue-hour"
  | "rose-edit"
  | "terra"
  | "glacier"
  | "monochrome"
  | "cobalt"
  /** —— 经典配色（旧版保留）—— */
  | "ivory"
  | "sage"
  | "ink"
  | "sand"
  | "mist"
  | "forest"
  /** —— 用户自定义配色（custom-<timestamp>，持久化在 store.customThemes）—— */
  | (string & {});

/** 单本作品海报模板 id（书籍 3 套 + 电影 3 套）。 */
export type SingleTemplateId =
  | "book_ticket"
  | "book_editorial"
  | "book_archive"
  | "film_ticket"
  | "film_editorial"
  | "film_archive";

export type SingleCategory = "books" | "films";

/**
 * 单本作品海报的扩展信息（按作品 id 存储）。
 * 全部字段可选：只有用户填写过的内容才会展示，禁止编造。
 * template / palette 为该作品的海报设计选择，切换模板时保留配色。
 */
export interface SingleWorkMeta {
  // —— 书籍扩展字段 ——
  translator?: string;
  publisher?: string;
  isbn?: string;
  wordCount?: string;
  readStart?: string;
  readEnd?: string;
  readDays?: string;
  // —— 电影扩展字段 ——
  titleEn?: string;
  cast?: string;
  country?: string;
  genre?: string;
  runtime?: string;
  watchDate?: string;
  // —— 通用：评价与排版 ——
  /** 金句摘录 */
  quote?: string;
  /** 一句话评价 */
  oneLiner?: string;
  /** 完整书评 / 影评（默认回退到作品自带的 note） */
  review?: string;
  /** 评价展示模式 */
  reviewMode?: "quote" | "full" | "oneline";
  /** 评论字号缩放（12–20，相对基准） */
  reviewSize?: number;
  /** 评论对齐方式 */
  reviewAlign?: "left" | "center";
  /** 个人署名 */
  signature?: string;
  /** 收藏编号（留空时自动按作品 id 生成稳定编号） */
  collectionNo?: string;
  // —— 设计选择（每作品独立） ——
  template?: SingleTemplateId;
  palette?: PaletteId;
  /** 仅票根模式：预览与导出只保留票根本体（无衬纸画布），打孔位置透明。 */
  ticketOnly?: boolean;
  /** 票根排版：classic 经典（封面居中+标题在上）；split 上下分栏（封面铺满上半，打孔横线分隔，信息全在下半）；horizontal 横向（左半封面、竖向撕票线、右半信息）。 */
  ticketVariant?: "classic" | "split" | "horizontal";
  /** 氛围衬纸：衬纸画布背景改为封面放大模糊，打孔真实透出背景；可与任意排版叠加。 */
  blurStage?: boolean;
  /** 清单序号「年度」：手工填写（如 01），留空则票根底部不展示该条目。 */
  serialYear?: string;
  /** 清单序号「累计」：手工填写（如 03），留空则票根底部不展示该条目。 */
  serialTotal?: string;
}
/** 与 PaletteId 同义的语义别名：主题系统统一使用该类型名。 */
export type ThemeId = PaletteId;
export type LayoutId = "a" | "b" | "c" | "d" | "puzzle-auto" | "puzzle-scatter" | "3x3" | "3x4" | "4x4" | "4x5" | "5x5";

export interface Work {
  id: string;
  title: string;
  creator: string;
  year?: string;
  /** 个人评分：10 分制（1~10 整数；五星展示按 /2 折算）。 */
  rating?: number;
  note: string;
  cover: string;
  /** 豆瓣链接（laketable「简介」列，link 类型）；仅阅读手账使用，可选不影响其它消费方 */
  douban?: string;
}

export interface JournalMeta {
  year: number;
  month: number;
  theme: string;
  summary: string;
  favorite: string;
}

export interface JournalDoc extends JournalMeta {
  books: Work[];
  films: Work[];
  music: Work[];
}

export interface JournalDesign {
  template: TemplateId;
  palette: PaletteId;
  layout: LayoutId;
}

/** 主题完整设计 Token（10 项）。所有海报模板统一从这里取色。 */
export interface ThemeColors {
  /** 海报背景色 */
  background: string;
  /** 内容衬底色 */
  surface: string;
  /** 主文字颜色 */
  textPrimary: string;
  /** 辅助文字颜色 */
  textSecondary: string;
  /** 强调色 */
  accent: string;
  /** 次强调色 */
  accentSecondary: string;
  /** 分割线颜色 */
  divider: string;
  /** 弱化信息颜色 */
  muted: string;
  /** 封面图片衬底色 */
  coverBackground: string;
  /** 装饰元素颜色 */
  decorative: string;
}

/** 预设主题配置（lib/theme.ts 中维护，海报组件不得硬编码颜色）。 */
export interface PosterTheme {
  id: PaletteId;
  name: string;
  latinName: string;
  description: string;
  colors: ThemeColors;
  /**
   * "classic" 表示旧版保留的经典配色；"custom" 表示用户自定义配色，选择器中单独分组展示；
   * "classic" 表示旧版保留的经典配色；"custom" 表示用户自定义/自动生成配色。
   */
  series?: "classic" | "custom";
}

/**
 * 海报渲染使用的完整调色板：Theme 完整 token + 旧字段别名。
 * bg/ink/soft/line 为历史模板使用的别名，与新 token 一一对应。
 */
export interface Palette extends ThemeColors {
  id: PaletteId;
  name: string;
  latinName: string;
  /** = background */
  bg: string;
  /** = textPrimary */
  ink: string;
  /** = textSecondary */
  soft: string;
  /** = divider */
  line: string;
}

export const CATEGORY_META: Record<
  Category,
  { index: string; cn: string; en: string; creatorLabel: string; unit: string }
> = {
  books: { index: "01", cn: "阅读", en: "READING", creatorLabel: "作者", unit: "本" },
  films: { index: "02", cn: "观影", en: "SCREENING", creatorLabel: "导演", unit: "部" },
  music: { index: "03", cn: "音乐", en: "LISTENING", creatorLabel: "音乐人", unit: "张" },
};

export const MONTH_EN = [
  "JANUARY",
  "FEBRUARY",
  "MARCH",
  "APRIL",
  "MAY",
  "JUNE",
  "JULY",
  "AUGUST",
  "SEPTEMBER",
  "OCTOBER",
  "NOVEMBER",
  "DECEMBER",
];

export const MONTH_CN = [
  "一月",
  "二月",
  "三月",
  "四月",
  "五月",
  "六月",
  "七月",
  "八月",
  "九月",
  "十月",
  "十一月",
  "十二月",
];

export const WEEKDAY_NOTE = "A PERSONAL RECORD OF BOOKS, FILMS & MUSIC";

export interface Entry {
  work: Work;
  category: Category;
}

export function flattenWorks(doc: JournalDoc): Entry[] {
  return [
    ...doc.books.map((work) => ({ work, category: "books" as Category })),
    ...doc.films.map((work) => ({ work, category: "films" as Category })),
    ...doc.music.map((work) => ({ work, category: "music" as Category })),
  ];
}

/** 「本期最爱」的特殊选项值：不指向具体作品，海报端原样展示文字。 */
export const FAVORITE_SPECIAL_VALUES = ["选不出来，都爱", "选不出来，都不太行"] as const;

/** 判断本期最爱是否为特殊选项（不指向具体作品）。 */
export function isFavoriteSpecial(favorite: string): boolean {
  return (FAVORITE_SPECIAL_VALUES as readonly string[]).includes(favorite);
}
