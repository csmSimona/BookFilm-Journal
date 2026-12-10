import type { ImportedEntry } from "./laketable";
import type { RawInput } from "./reading-journal/import/normalize";
import type { SingleWorkMeta } from "./types";

/**
 * 微信读书数据采集（浏览器端，经 /api/weread 代理调用官方 Agent Gateway）。
 * 采集口径与 scripts/weread-import.mjs 一致：
 *   书架完读书目（finishReading=1）→ 读完时间 / 分类 / 划线 / 想法 / 书评评分。
 * 产出两份数据，分别写入月度记录（importEntries）与阅读手账（commitImport）。
 */

const SKILL_VERSION = "1.0.6";
const REQUEST_GAP_MS = 250; // 官方协议有限频，逐请求小间隔防限速

export interface WereadProgress {
  done: number;
  total: number;
  title: string;
}

export interface WereadCollectResult {
  /** 月度记录条目（与导入文件解析结果同构） */
  monthly: ImportedEntry[];
  /** 阅读手账原始数据（Books + Notes，与 xlsx 解析结果同构） */
  raw: RawInput;
  stats: {
    books: number;
    /** 月度记录中缺读完日期被跳过的本数（仍会进阅读手账） */
    monthlySkipped: number;
    failed: number;
    highlights: number;
    thoughts: number;
    reviews: number;
  };
}

async function callWeread(
  apiKey: string,
  apiName: string,
  params: Record<string, unknown> = {},
): Promise<Record<string, unknown>> {
  const res = await fetch("/api/weread", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apiKey, apiName, params }),
  });
  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!json) {
    throw new Error(`${apiName} 网关无响应`);
  }
  const errcode = json.errcode;
  if (errcode !== undefined && errcode !== 0) {
    throw new Error(`${apiName} errcode=${errcode} ${String(json.errmsg ?? "")}`);
  }
  return json;
}

let lastCall = 0;
/** 统一限频包装（官方接口有频控） */
async function throttled(
  apiKey: string,
  apiName: string,
  params: Record<string, unknown> = {},
): Promise<Record<string, unknown>> {
  const wait = REQUEST_GAP_MS - (Date.now() - lastCall);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();
  return callWeread(apiKey, apiName, params);
}

const fmtDate = (ts: unknown): string => {
  if (!ts) return "";
  const d = new Date(Number(ts) * 1000);
  return Number.isNaN(d.getTime())
    ? ""
    : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const fmtDateTime = (ts: unknown): string => {
  if (!ts) return "";
  const d = new Date(Number(ts) * 1000);
  if (Number.isNaN(d.getTime())) return "";
  return `${fmtDate(ts)} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
};

/** 单本采集：读完时间 / 分类 / 划线 / 想法与书评 */
interface WereadBook {
  bookId: string;
  title: string;
  author: string;
  cover: string;
  finishDate: string;
  category: string;
  review: string;
  star: number;
  highlights: { quote: string; createdAt: string; ts: number }[];
  thoughts: { quote: string; thought: string; createdAt: string; ts: number }[];
}

async function collectBook(apiKey: string, shelfBook: Record<string, unknown>): Promise<WereadBook> {
  const bookId = String(shelfBook.bookId ?? "");
  const rec: WereadBook = {
    bookId,
    title: String(shelfBook.title ?? "").trim(),
    author: String(shelfBook.author ?? "").trim(),
    cover: String(shelfBook.cover ?? "").trim(),
    finishDate: "",
    category: "",
    review: "",
    star: 0,
    highlights: [],
    thoughts: [],
  };

  // 读完时间：仅 progress=100 时返回 finishTime；缺失时回退最近阅读时间
  const progress = await throttled(apiKey, "/book/getprogress", { bookId });
  const p = (progress.book ?? {}) as Record<string, unknown>;
  rec.finishDate = fmtDate(p.finishTime) || fmtDate(shelfBook.readUpdateTime);

  // 分类（书籍详情，可缺）
  try {
    const info = await throttled(apiKey, "/book/info", { bookId });
    const b = (info.book ?? {}) as Record<string, unknown>;
    rec.category = String(b.category ?? "").trim();
  } catch {
    /* 分类可缺 */
  }

  // 划线（自动过滤书签，只返回划线）
  const marks = await throttled(apiKey, "/book/bookmarklist", { bookId });
  const updated = (marks.updated ?? []) as Record<string, unknown>[];
  rec.highlights = updated
    .map((m) => ({
      quote: String(m.markText ?? "").trim(),
      createdAt: fmtDateTime(m.createTime),
      ts: Number(m.createTime ?? 0),
    }))
    .filter((m) => m.quote)
    .sort((x, y) => x.ts - y.ts);

  // 想法/书评（划线想法带 abstract；整本书评无 abstract 且 isFinish）
  const reviews: Record<string, unknown>[] = [];
  let synckey = 0;
  for (;;) {
    const page = await throttled(apiKey, "/review/list/mine", { bookid: bookId, synckey, count: 20 });
    reviews.push(...((page.reviews ?? []) as Record<string, unknown>[]));
    if (page.hasMore !== 1) break;
    synckey = Number(page.synckey ?? synckey);
  }
  for (const item of reviews) {
    const r = (item.review ?? {}) as Record<string, unknown>;
    const content = String(r.content ?? "").trim();
    if (!content) continue;
    const abstract = String(r.abstract ?? "").trim();
    const star = Number(r.star ?? -1);
    const isBookReview = !abstract && (r.isFinish === 1 || r.isFinish === true);
    if (isBookReview) {
      rec.review = content;
      if (star > 0) rec.star = star;
    } else {
      rec.thoughts.push({
        quote: abstract,
        thought: content,
        createdAt: fmtDateTime(r.createTime),
        ts: Number(r.createTime ?? 0),
      });
    }
  }
  return rec;
}

/** 拉取书架完读书目并逐本采集，onProgress 汇报进度（done 从 1 开始） */
export async function collectWeread(
  apiKey: string,
  onProgress?: (p: WereadProgress) => void,
): Promise<WereadCollectResult> {
  const shelf = await throttled(apiKey, "/shelf/sync");
  const shelfBooks = ((shelf.books ?? []) as Record<string, unknown>[]).filter(
    (b) => b.finishReading === 1,
  );
  if (shelfBooks.length === 0) {
    throw new Error("书架中没有标记「读完」的书");
  }

  const books: WereadBook[] = [];
  let failed = 0;
  for (let i = 0; i < shelfBooks.length; i++) {
    const b = shelfBooks[i];
    const title = String(b.title ?? "").trim();
    onProgress?.({ done: i + 1, total: shelfBooks.length, title });
    try {
      books.push(await collectBook(apiKey, b));
    } catch (err) {
      failed++;
      console.warn(`「${title}」采集失败：${err instanceof Error ? err.message : err}`);
    }
  }
  if (books.length === 0) {
    throw new Error(failed > 0 ? `${failed} 本全部采集失败，请检查 API Key 是否有效` : "没有可导入的数据");
  }

  // ── 月度记录条目（评分 5 分制 ×2 → 10 分制）──
  const monthly: ImportedEntry[] = [];
  let monthlySkipped = 0;
  for (const r of books) {
    const m = r.finishDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) {
      monthlySkipped++;
      continue;
    }
    const [, y, mo, d] = m;
    const meta: Partial<SingleWorkMeta> = { readEnd: `${mo}.${d}` };
    monthly.push({
      year: Number(y),
      month: Number(mo),
      category: "books",
      work: {
        title: r.title,
        creator: r.author,
        year: "",
        rating: r.star > 0 ? Math.min(10, Math.round(r.star * 2)) : undefined,
        note: r.review,
        cover: r.cover,
        douban: "",
      },
      meta,
    });
  }

  // ── 阅读手账 Books + Notes ──
  const rawBooks = books.map((r) => ({
    id: `wr-${r.bookId}`,
    title: r.title,
    author: r.author,
    publisher: "",
    coverUrl: r.cover,
    description: "",
    doubanUrl: "",
    rating: r.star > 0 ? String(Math.min(10, Math.round(r.star * 2))) : "",
    status: "finished",
    startDate: "",
    finishDate: r.finishDate,
    reviewContent: r.review,
  }));
  const rawNotes: Record<string, unknown>[] = [];
  for (const r of books) {
    const bookId = `wr-${r.bookId}`;
    r.highlights.forEach((h, i) => {
      rawNotes.push({
        id: `${bookId}-h${i}`,
        bookId,
        quoteContent: h.quote,
        pageNumber: "",
        thoughtContent: "",
        createdAt: h.createdAt,
      });
    });
    r.thoughts.forEach((t, i) => {
      // 想法优先合并进原文相同的划线条目；无对应划线则单列纯想法
      const target = t.quote
        ? rawNotes.find(
            (n) =>
              n.bookId === bookId && n.quoteContent === t.quote && !n.thoughtContent,
          )
        : null;
      if (target) {
        target.thoughtContent = t.thought;
      } else {
        rawNotes.push({
          id: `${bookId}-t${i}`,
          bookId,
          quoteContent: t.quote,
          pageNumber: "",
          thoughtContent: t.thought,
          createdAt: t.createdAt,
        });
      }
    });
  }
  rawNotes.sort((a, b) =>
    (String(a.createdAt) || "9999").localeCompare(String(b.createdAt) || "9999"),
  );

  return {
    monthly,
    raw: { books: rawBooks, notes: rawNotes, bookSheet: "Books", noteSheet: "Notes" },
    stats: {
      books: books.length,
      monthlySkipped,
      failed,
      highlights: books.reduce((n, r) => n + r.highlights.length, 0),
      thoughts: books.reduce((n, r) => n + r.thoughts.length, 0),
      reviews: books.filter((r) => r.review).length,
    },
  };
}
