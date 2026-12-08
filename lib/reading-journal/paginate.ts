import type { JournalBook, JournalNote, PageItem, PageSpec } from "./types";
import { cleanRichText } from "./text";

/**
 * 纯函数分页：把一本书的内容切成 PageSpec 序列。
 * 与旧版「整块装填（放不下整块换页）」不同，本版按行拆分装填——
 * 简介/书摘/书评/想法卡片均可跨页被隔断：当前页剩余空间装多少行就装多少行，
 * 其余行续在下页；「续上页」标记只出现在真实翻页断点（pageBreakBefore）。
 * 采用字符估算折行而非 DOM 测量——page-flip 接管 DOM 后无法可靠测量，
 * 且结果确定、可测试。anchors 稳定（note-<id> / intro-<i> / review-<i>）供搜索定位。
 */

/** CJK 等宽字符记 1，ASCII 记 0.55（近似半角宽度） */
export function textWeight(text: string): number {
  let w = 0;
  for (const ch of text) w += ch.codePointAt(0)! > 0x2e7f ? 1 : 0.55;
  return w;
}

// ── 手写体排版参数（纸张 520×720，左右留白各 50，底部页码预留）──
const PAGE_H = 720;
const PAGE_TOP_PAD = 52;
const PAGE_BOTTOM_PAD = 66;
/** 每页可用内容高度 */
const CONTENT_H = PAGE_H - PAGE_TOP_PAD - PAGE_BOTTOM_PAD; // ≈ 602

const QUOTE_CPL = 25; // 书摘每行 CJK 字数
const QUOTE_LH = 30;
const THOUGHT_CPL = 26; // 想法卡片内每行
const THOUGHT_LH = 27;
const THOUGHT_OVERHEAD = 38; // 想法卡片上下边距 + 边框
const BODY_CPL = 28; // 简介每行
const BODY_LH = 28;
const REVIEW_CPL = 24; // 书评每行（16px）
const REVIEW_LH = 32;

/** 块间距（渲染层 marginTop 24，与估算一致） */
const PARA_GAP = 24;
/** 分节标题（分割线 + 小节小标）高度 */
const SECTION_HEADER_H = 44;
/** 「· 续上页 ·」标记高度 */
const CONT_MARKER_H = 20;
/** 书评末尾 END 装饰高度 */
const END_MARKER_H = 44;
/** 信息头（封面 + 大标题 + 信息行）估算高度 */
const INFO_HEADER_H = 216;
/** 信息头与上一本书同页时分隔线高度（1.5 线 + 24 下边距） */
const BOOK_DIVIDER_H = 26;

/**
 * 按段折行：显式 \n 分段，每段按字宽折到 cpl。
 * 估算结果只用于分页高度计算——渲染层用 sliceParasText 还原自然段落文本，
 * 由浏览器按容器宽度自然换行，避免「预估折行位置」被 \n 写死导致的孤字换行。
 */
function wrapParas(text: string, cpl: number): string[][] {
  return cleanRichText(text).split("\n").map((para) => {
    const lines: string[] = [];
    let line = "";
    let w = 0;
    for (const ch of para) {
      const cw = ch.codePointAt(0)! > 0x2e7f ? 1 : 0.55;
      if (w + cw > cpl && line) {
        lines.push(line);
        line = "";
        w = 0;
      }
      line += ch;
      w += cw;
    }
    lines.push(line);
    return lines;
  });
}

/** 段落组的总行数 */
function paraLineCount(paras: string[][]): number {
  let n = 0;
  for (const lines of paras) n += lines.length;
  return n;
}

/**
 * 取段落组第 [offset, offset+take) 行范围内的文本。
 * 同一段落被截的行拼接还原（无换行符），段落之间保留 \n——
 * 渲染时浏览器自然换行，段内不再有强制断点。
 */
function sliceParasText(paras: string[][], offset: number, take: number): string {
  const parts: string[] = [];
  let idx = 0;
  for (const lines of paras) {
    const start = idx;
    idx += lines.length;
    if (idx <= offset || start >= offset + take) continue;
    const from = Math.max(0, offset - start);
    const to = Math.min(lines.length, offset + take - start);
    parts.push(lines.slice(from, to).join(""));
  }
  return parts.join("\n");
}

type StreamElem =
  | { kind: "info"; book: JournalBook }
  | { kind: "body"; bookId: string; review: boolean; paras: string[][] }
  | { kind: "note"; bookId: string; note: JournalNote; quoteParas: string[][]; thoughtParas: string[][] };

/** 把一本书展开为有序内容块：信息头 → 简介 → 书摘(+想法) → 书评 */
function bookBlocks(book: JournalBook): StreamElem[] {
  const blocks: StreamElem[] = [{ kind: "info", book }];
  if (cleanRichText(book.description).trim()) {
    blocks.push({ kind: "body", bookId: book.id, review: false, paras: wrapParas(book.description, BODY_CPL) });
  }
  for (const note of book.notes) {
    const quote = cleanRichText(note.quoteContent);
    const thought = cleanRichText(note.thoughtContent);
    if (!quote.trim() && !thought.trim()) continue;
    blocks.push({
      kind: "note",
      bookId: book.id,
      note,
      quoteParas: quote.trim() ? wrapParas(quote, QUOTE_CPL) : [],
      thoughtParas: thought.trim() ? wrapParas(thought, THOUGHT_CPL) : [],
    });
  }
  if (cleanRichText(book.reviewContent).trim()) {
    blocks.push({ kind: "body", bookId: book.id, review: true, paras: wrapParas(book.reviewContent, REVIEW_CPL) });
  }
  return blocks;
}

/**
 * 统一连续装填：把内容块流式装进纸张页序列。
 * - 信息头作为普通块参与装填：当前页剩余空间足够时，下一本书的扉页直接接在
 *   本页下方——只有信息头的书可以多本同页，不产生大留白。
 * - 简介/书摘/书评/想法均按行跨页拆分；「续上页」标记只出现在真实翻页断点。
 */
function fillStream(blocks: StreamElem[]): { pages: PageSpec[]; bookStartPage: Record<string, number> } {
  const pages: PageSpec[] = [];
  const bookStartPage: Record<string, number> = {};
  let current: PageSpec = { id: "page-0", anchors: [], items: [], bookId: undefined };
  let used = 0;
  const flush = () => {
    if (current.items.length) {
      // 页面归属书：若本页有新书扉页，以最后一本为准（目录高亮/进度跟随新书）
      const lastInfo = [...current.items].reverse().find((it) => it.type === "info");
      current.bookId = lastInfo?.bookId ?? current.items[0].bookId;
      pages.push(current);
    }
    current = { id: `page-${pages.length}`, anchors: [], items: [] };
    used = 0;
  };
  const push = (anchor: string, item: PageItem, height: number) => {
    // 落在空白页顶的续排块 = 真实跨页断点，渲染层据此显示「续上页」
    if (current.items.length === 0 && pages.length > 0) item.pageBreakBefore = true;
    current.anchors.push(anchor);
    current.items.push(item);
    used += height;
  };

  let firstNote = true;
  for (const el of blocks) {
    // ── 信息头：剩余空间足够就接在当前页（多本薄书同页），否则换页 ──
    if (el.kind === "info") {
      // 与上一本书同页时带分隔线，预留其高度
      if (used > 0 && used + INFO_HEADER_H + BOOK_DIVIDER_H > CONTENT_H) flush();
      const divider = current.items.length > 0;
      bookStartPage[el.book.id] = pages.length;
      push(`${el.book.id}:info`, {
        type: "info",
        bookId: el.book.id,
        bookDivider: divider,
      }, INFO_HEADER_H + (divider ? BOOK_DIVIDER_H : 0));
      firstNote = true;
      continue;
    }

    if (el.kind === "body") {
      const LH = el.review ? REVIEW_LH : BODY_LH;
      const anchorBase = `${el.bookId}:${el.review ? "review" : "intro"}`;
      let offset = 0;
      let idx = 0;
      const total = paraLineCount(el.paras);
      while (offset < total) {
        const headerH = idx === 0 ? SECTION_HEADER_H : CONT_MARKER_H;
        let take = Math.max(0, Math.floor((CONTENT_H - used - headerH) / LH));
        if (take === 0) {
          if (used > 0) {
            flush();
            continue;
          }
          take = Math.floor(CONTENT_H / LH);
        }
        // 关键：take 不得超过本块剩余行数，否则高度按整页计费会把本页其余空间浪费掉
        take = Math.min(take, total - offset);
        // 书评 END 装饰须与最后片段同页：放不下则少取一行留给下页
        if (el.review && offset + take >= total) {
          while (take > 1 && used + headerH + take * LH + PARA_GAP + END_MARKER_H > CONTENT_H) take--;
        }
        const isLast = offset + take >= total;
        push(`${anchorBase}-${idx}`, {
          type: el.review ? "review" : "intro",
          bookId: el.bookId,
          text: sliceParasText(el.paras, offset, take),
          chunkIndex: idx,
          last: isLast,
          sectionStart: idx === 0,
        }, headerH + take * LH + PARA_GAP);
        offset += take;
        idx++;
      }
      continue;
    }

    // ── 书摘：按行拆分跨页；想法卡片同样按行拆分，不再整卡挪页 ──
    const anchorBase = `${el.bookId}:note-${el.note.id}`;
    let idx = 0;
    let offset = 0;
    const total = paraLineCount(el.quoteParas);
    while (offset < total) {
      const headerH = idx === 0 ? (firstNote ? SECTION_HEADER_H : 0) : CONT_MARKER_H;
      let take = Math.max(0, Math.floor((CONTENT_H - used - headerH) / QUOTE_LH));
      if (take === 0) {
        if (used > 0) {
          flush();
          continue;
        }
        take = Math.floor(CONTENT_H / QUOTE_LH);
      }
      take = Math.min(take, total - offset);
      const isLast = offset + take >= total;
      push(idx === 0 ? anchorBase : `${anchorBase}-c${idx}`, {
        type: "note",
        bookId: el.bookId,
        noteId: el.note.id,
        text: sliceParasText(el.quoteParas, offset, take),
        quoteFirst: idx === 0,
        quoteLast: isLast,
        sectionStart: idx === 0 && firstNote,
      }, headerH + take * QUOTE_LH + PARA_GAP);
      offset += take;
      idx++;
    }
    // 想法卡片：按行拆分跨页续排；首片段带 ✍️ 与定位锚点
    let ti = 0;
    const thoughtTotal = paraLineCount(el.thoughtParas);
    while (ti < thoughtTotal) {
      let take = Math.max(0, Math.floor((CONTENT_H - used - THOUGHT_OVERHEAD) / THOUGHT_LH));
      if (take === 0) {
        if (used > 0) {
          flush();
          continue;
        }
        take = Math.floor(CONTENT_H / THOUGHT_LH);
      }
      take = Math.min(take, thoughtTotal - ti);
      push(ti === 0 ? `${anchorBase}-t` : `${anchorBase}-t${ti}`, {
        type: "note",
        bookId: el.bookId,
        noteId: el.note.id,
        thought: true,
        thoughtFirst: ti === 0,
        text: sliceParasText(el.thoughtParas, ti, take),
      }, THOUGHT_OVERHEAD + take * THOUGHT_LH + PARA_GAP);
      ti += take;
    }
    firstNote = false;
  }
  flush();
  return { pages, bookStartPage };
}

/**
 * 装填一本书（单书流式分页；anchors 带 `bookId:` 前缀，与整本装订一致）。
 * 简介与书评跨页续排；书摘与想法卡片均按行跨页拆分（续上页标记只出现在真实翻页处）；
 * 页面装不下时按行截断换页，不产生整块挪页的大留白。
 */
export function paginateBook(book: JournalBook): PageSpec[] {
  return fillStream(bookBlocks(book)).pages;
}

/** 按 finishDate → startDate → 「未分类」取归档年份；无日期返回 null */
export function bookYear(book: { finishDate: string; startDate: string }): number | null {
  const year = Number((book.finishDate || book.startDate).slice(0, 4));
  return Number.isInteger(year) && year > 1900 ? year : null;
}

/** 重复判定键：归一化 title+author（去空格、小写） */
export function duplicateKey(title: string, author: string): string {
  return `${title.replace(/\s+/g, "").toLowerCase()}|${author.replace(/\s+/g, "").toLowerCase()}`;
}

// ── 整本手账连续装订 ──

/** 连续装订结果：全局页序列 + 每本书的起始页 / 页数（供目录跳转与进度换算） */
export interface VolumePages {
  pages: PageSpec[];
  /** bookId → 该书第一页的全局索引 */
  bookStartPage: Record<string, number>;
  /** bookId → 该书页数 */
  bookPageCounts: Record<string, number>;
}

/**
 * 把所有书装订成一本连续的手账（全册单一内容流）：
 * 一本书排完即接下一本，翻过上一本的末页就是下一本的扉页；
 * 只有信息头的薄书可与相邻内容同页，不留大空白。
 * 每本书的 anchors 加上 `bookId:` 前缀保证全局唯一（搜索/目录定位用）。
 */
export function paginateAllBooks(books: JournalBook[]): VolumePages {
  const blocks = books.flatMap((b) => bookBlocks(b));
  const { pages, bookStartPage } = fillStream(blocks);
  const bookPageCounts: Record<string, number> = {};
  const starts = books.map((b) => bookStartPage[b.id] ?? 0);
  books.forEach((b, i) => {
    const end = i + 1 < books.length ? starts[i + 1] : pages.length;
    bookPageCounts[b.id] = Math.max(1, end - starts[i]);
  });
  return { pages, bookStartPage, bookPageCounts };
}
