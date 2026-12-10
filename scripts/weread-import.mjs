#!/usr/bin/env node
/**
 * 微信读书 → 月度记录 / 阅读手账 导入文件生成器
 *
 * 依赖官方微信读书 Skill 的开放接口（与官方 weread-skills 技能同一 Gateway）：
 *   POST https://i.weread.qq.com/api/agent/gateway
 *   Authorization: Bearer $WEREAD_API_KEY（wrk- 前缀，官网 https://weread.qq.com/r/weread-skills 获取）
 *
 * 采集内容：
 *   - 书架完读书目（/shelf/sync finishReading=1）
 *   - 每本：读完时间（/book/getprogress finishTime）、分类（/book/info category）
 *   - 划线（/book/bookmarklist markText）与想法/书评（/review/list/mine）
 *
 * 产物（写入 ~/Downloads，可用 --out 指定目录）：
 *   weread-monthly-reading.xlsx  → 月度记录「导入数据」面板导入（阅读 · xlsx）
 *   weread-reading-journal.xlsx  → 阅读手账导入对话框导入（Books + Notes 双 Sheet）
 *
 * 用法：
 *   export WEREAD_API_KEY=wrk-xxxx   # 或写入 ~/.zshrc
 *   npm run weread
 */

import * as XLSX from "xlsx";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import process from "node:process";

const GATEWAY = "https://i.weread.qq.com/api/agent/gateway";
const SKILL_VERSION = "1.0.6";
const REQUEST_GAP_MS = 250; // 官方协议有限频，逐请求小间隔防限速

// ── 参数 ──
const args = process.argv.slice(2);
const outIdx = args.indexOf("--out");
const OUT_DIR =
  outIdx >= 0 && args[outIdx + 1]
    ? path.resolve(args[outIdx + 1])
    : path.join(os.homedir(), "Downloads");

const key = process.env.WEREAD_API_KEY;
if (!key || !key.startsWith("wrk-")) {
  console.error(
    "未设置 WEREAD_API_KEY。\n" +
      "获取方式：打开 https://weread.qq.com/r/weread-skills →「快速配置」→「获取 API Key」，\n" +
      "然后执行：export WEREAD_API_KEY=\"wrk-你的密钥\"（或写入 ~/.zshrc）",
  );
  process.exit(1);
}

// ── Gateway 调用（参数平铺在 body 顶层，见官方 SKILL.md 请求格式）──
let lastCall = 0;
async function callApi(apiName, params = {}) {
  const wait = REQUEST_GAP_MS - (Date.now() - lastCall);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();
  const res = await fetch(GATEWAY, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ api_name: apiName, ...params, skill_version: SKILL_VERSION }),
  });
  if (!res.ok) {
    throw new Error(`${apiName} HTTP ${res.status}`);
  }
  const json = await res.json();
  if (json.errcode !== undefined && json.errcode !== 0) {
    throw new Error(`${apiName} errcode=${json.errcode} ${json.errmsg ?? ""}`);
  }
  return json;
}

// ── 时间工具 ──
const fmtDate = (ts) => {
  if (!ts) return "";
  const d = new Date(Number(ts) * 1000);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const fmtDateTime = (ts) => {
  if (!ts) return "";
  const d = new Date(Number(ts) * 1000);
  if (Number.isNaN(d.getTime())) return "";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${fmtDate(ts)} ${hh}:${mm}:${ss}`;
};

// ── 采集 ──
async function collect() {
  const shelf = await callApi("/shelf/sync");
  const finished = (shelf.books ?? []).filter((b) => b.finishReading === 1);
  console.log(`书架完读书目：${finished.length} 本`);
  if (finished.length === 0) {
    console.log("书架中没有标记「读完」的书，结束。");
    return [];
  }

  const records = [];
  let failed = 0;
  for (const b of finished) {
    const bookId = String(b.bookId ?? "");
    const rec = {
      bookId,
      title: String(b.title ?? "").trim(),
      author: String(b.author ?? "").trim(),
      cover: String(b.cover ?? "").trim(),
      readUpdateTime: b.readUpdateTime,
      finishDate: "",
      category: "",
      review: "", // 整本书评
      star: 0, // 书评评分 0-5（0/-1 = 无）
      highlights: [], // [{ quote, createdAt }]
      thoughts: [], // [{ quote, thought, createdAt }]
    };
    try {
      // 读完时间：仅 progress=100 时返回 finishTime；缺失时回退最近阅读时间
      const progress = await callApi("/book/getprogress", { bookId });
      const p = progress.book ?? {};
      rec.finishDate = fmtDate(p.finishTime) || fmtDate(b.readUpdateTime);
      if (!p.finishTime && b.readUpdateTime) {
        console.warn(`  「${rec.title}」无读完时间，用最近阅读时间 ${rec.finishDate} 近似`);
      }

      // 分类（书籍详情）
      try {
        const info = await callApi("/book/info", { bookId });
        rec.category = String(info.book?.category ?? info.category ?? "").trim();
      } catch {
        /* 分类可缺 */
      }

      // 划线（自动过滤书签，只返回 type=1）
      const marks = await callApi("/book/bookmarklist", { bookId });
      rec.highlights = (marks.updated ?? [])
        .map((m) => ({
          quote: String(m.markText ?? "").trim(),
          createdAt: fmtDateTime(m.createTime),
          ts: Number(m.createTime ?? 0),
        }))
        .filter((m) => m.quote)
        .sort((x, y) => x.ts - y.ts);

      // 想法/书评（划线想法带 abstract；整本书评无 abstract 且 isFinish）
      const reviews = [];
      let synckey = 0;
      for (;;) {
        const page = await callApi("/review/list/mine", { bookid: bookId, synckey, count: 20 });
        reviews.push(...(page.reviews ?? []));
        if (page.hasMore !== 1) break;
        synckey = page.synckey ?? synckey;
      }
      for (const item of reviews) {
        const r = item.review ?? {};
        const content = String(r.content ?? "").trim();
        const abstract = String(r.abstract ?? "").trim();
        if (!content) continue;
        const entry = {
          quote: abstract,
          thought: content,
          createdAt: fmtDateTime(r.createTime),
          ts: Number(r.createTime ?? 0),
        };
        const star = Number(r.star ?? -1);
        const isBookReview = !abstract && (r.isFinish === 1 || r.isFinish === true);
        if (isBookReview) {
          rec.review = content;
          if (star > 0) rec.star = star;
        } else {
          rec.thoughts.push(entry);
        }
      }
      records.push(rec);
      console.log(
        `  「${rec.title}」读完 ${rec.finishDate}，划线 ${rec.highlights.length}，想法 ${rec.thoughts.length}${rec.review ? "，含书评" : ""}`,
      );
    } catch (err) {
      failed++;
      console.warn(`  「${rec.title}」采集失败：${err.message}`);
    }
  }
  if (failed) console.warn(`${failed} 本采集失败，已跳过（不影响其余书目）`);
  return records;
}

// ── 生成月度记录导入文件（列结构与 monthly-reading-template.xlsx 一致）──
function buildMonthlyWorkbook(records) {
  const rows = records.map((r) => ({
    书名: r.title,
    作者: r.author,
    封面: r.cover,
    简介: "", // 微信读书接口不含豆瓣链接，留空
    读完日期: r.finishDate,
    // 官方书评评分为 5 分制（0-5，-1=无评分）；月度评分列同口径，导入时 ×2 转 10 分制
    评分: r.star > 0 ? r.star : "",
    书评: r.review,
    类型: r.category,
    阅读年份: r.finishDate ? Number(r.finishDate.slice(0, 4)) : "",
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows, {
    header: ["书名", "作者", "封面", "简介", "读完日期", "评分", "书评", "类型", "阅读年份"],
  }), "Sheet");
  return XLSX.write(wb, { bookType: "xlsx", type: "buffer" });
}

// ── 生成阅读手账导入文件（列结构与 reading-journal 模板一致）──
function buildJournalWorkbook(records) {
  const books = records.map((r) => ({
    id: `wr-${r.bookId}`,
    title: r.title,
    author: r.author,
    publisher: "",
    coverUrl: r.cover,
    description: "",
    doubanUrl: "",
    // 手账评分 1~10；微信读书书评 5 分制 ×2
    rating: r.star > 0 ? Math.min(10, r.star * 2) : "",
    status: "finished",
    startDate: "",
    finishDate: r.finishDate,
    reviewContent: r.review,
  }));
  const notes = [];
  for (const r of records) {
    const bookId = `wr-${r.bookId}`;
    r.highlights.forEach((h, i) => {
      // 划线本身一条；若某想法的划线原文与之相同，想法挂在划线条目的 thoughtContent
      notes.push({
        id: `${bookId}-h${i}`,
        bookId,
        quoteContent: h.quote,
        pageNumber: "",
        thoughtContent: "",
        createdAt: h.createdAt,
      });
    });
    r.thoughts.forEach((t, i) => {
      // 优先把想法合并进对应划线条目（原文相同）；无对应划线则单列一条纯想法
      const target = t.quote
        ? notes.find((n) => n.bookId === bookId && n.quoteContent === t.quote && !n.thoughtContent)
        : null;
      if (target) {
        target.thoughtContent = t.thought;
      } else {
        notes.push({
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
  // 按创建时间排序（时间串即排序键；空时间排最后）
  notes.sort((a, b) => (a.createdAt || "9999").localeCompare(b.createdAt || "9999"));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(books, {
    header: ["id", "title", "author", "publisher", "coverUrl", "description", "doubanUrl", "rating", "status", "startDate", "finishDate", "reviewContent"],
  }), "Books");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(notes, {
    header: ["id", "bookId", "quoteContent", "pageNumber", "thoughtContent", "createdAt"],
  }), "Notes");
  return XLSX.write(wb, { bookType: "xlsx", type: "buffer" });
}

// ── 主流程 ──
const records = await collect();
if (records.length === 0) {
  console.log("没有可导入的数据。");
  process.exit(0);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const monthlyPath = path.join(OUT_DIR, "weread-monthly-reading.xlsx");
const journalPath = path.join(OUT_DIR, "weread-reading-journal.xlsx");
fs.writeFileSync(monthlyPath, buildMonthlyWorkbook(records));
fs.writeFileSync(journalPath, buildJournalWorkbook(records));

const highlights = records.reduce((n, r) => n + r.highlights.length, 0);
const thoughts = records.reduce((n, r) => n + r.thoughts.length, 0);
console.log("\n已生成：");
console.log(`  ${monthlyPath}（${records.length} 本 → 月度记录「导入数据」导入）`);
console.log(`  ${journalPath}（书摘 ${highlights} / 想法 ${thoughts} → 阅读手账导入）`);
