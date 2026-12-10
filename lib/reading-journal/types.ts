/**
 * 数字阅读手账（Digital Reading Journal）数据模型。
 * Excel 与 JSON 导入统一转换为此结构后入库（IndexedDB）。
 */

export interface JournalNote {
  id: string;
  bookId: string;
  /** 书摘原文；与 thoughtContent 同属一条记录、永远成对渲染 */
  quoteContent: string;
  /** 书籍页码；空则不展示 */
  pageNumber: number | null;
  /** 对应的个人想法；允许为空 → 只展示书摘 */
  thoughtContent: string;
  createdAt: string;
}

export interface JournalBook {
  id: string;
  title: string;
  author: string;
  publisher: string;
  /** 封面图片 URL；允许为空 → 渲染占位封面 */
  coverUrl: string;
  /** 书籍简介；为空则整个简介模块不显示 */
  description: string;
  /** 豆瓣链接；存在时书名为新窗口超链接 */
  doubanUrl: string;
  /** 1~10 分；null 表示未评分（不显示评分模块） */
  rating: number | null;
  /** 阅读状态 */
  status: string;
  /** 开始阅读日期 yyyy-MM-dd，空串表示无 */
  startDate: string;
  /** 读完日期 yyyy-MM-dd，空串表示无 */
  finishDate: string;
  /** 个人书评；为空则整个书评模块不显示 */
  reviewContent: string;
  notes: JournalNote[];
  updatedAt: number;
}

/**
 * 一个内容块（流式排版的最小装填单元）。
 * 参考手写笔记的排版形式：信息头 / 简介 / 书摘(+想法) / 书评
 * 作为连续内容流式装填进纸张页，一页可容纳多个书摘块。
 */
export interface PageItem {
  type: PageItemType;
  /** 本块所属书籍 id（整本装订后同页可能混排多本书） */
  bookId?: string;
  /** type === "note" 时对应的 JournalNote.id */
  noteId?: string;
  /** 展示文本：intro/review 为分块；note 为书摘片段或想法全文 */
  text?: string;
  /** 分块序号，>0 时渲染「续上页」标记 */
  chunkIndex?: number;
  /** 是否为本文本块最后一片（书评 END 标记） */
  last?: boolean;
  /** note：本片段是否书摘首段（📌 图钉） */
  quoteFirst?: boolean;
  /** note：本片段是否书摘末段（原书页码缀于段尾） */
  quoteLast?: boolean;
  /** note：本块为想法卡片片段（按行跨页拆分） */
  thought?: boolean;
  /** note：本片段是否想法卡片首段（✍️ 记号） */
  thoughtFirst?: boolean;
  /** 本块是否起始于新页顶（真实跨页断点）——「续上页」标记只在此处渲染 */
  pageBreakBefore?: boolean;
  /** 信息头：与上一本书内容同页时渲染分隔线，区分书的边界 */
  bookDivider?: boolean;
  /** 章节起始块：渲染分割线 + 小节标题（简介 ABOUT / 书摘 NOTES / 书评 REVIEW） */
  sectionStart?: boolean;
}

export type PageItemType = "info" | "intro" | "note" | "review";

/**
 * 一张纸张页的装填结果（由 paginateBook 纯函数产出）。
 * anchors 收录本页所有内容块的稳定 id（info / intro-<i> / note-<noteId> / review-<i>），
 * 供搜索结果反查页码（search.ts 仍按 anchor id 命中）。
 */
export interface PageSpec {
  id: string;
  anchors: string[];
  items: PageItem[];
  /** 本页所属书籍 id（整本手账连续装订时由 paginateAllBooks 填充；空白装订页沿用前一本书） */
  bookId?: string;
}

/** 按 anchor id 反查页码（找不到返回 -1） */
export function findPageBySpecId(pages: PageSpec[], specId: string): number {
  return pages.findIndex((p) => p.anchors.includes(specId));
}

/** 单条导入数据的校验错误（行号 + 原因），不影响其余行导入 */
export interface ImportError {
  sheet: string;
  row: number;
  message: string;
}

/** 导入预览：合法数据 / 错误明细 / 与已有库重复的书 */
export interface ImportPreview {
  valid: JournalBook[];
  errors: ImportError[];
  /** incoming 为待导入书，existing 为库中已有书 */
  duplicates: { incoming: JournalBook; existing: JournalBook }[];
}

/** 重复数据处理策略 */
export type DuplicateStrategy = "skip" | "update" | "merge" | "cancel";

/** 导入完成统计 */
export interface ImportStats {
  books: number;
  notes: number;
  skipped: number;
  failed: number;
}
