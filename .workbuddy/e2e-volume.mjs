// E2E：整本手账连续装订验证
// 1. 三本书连续排页，翻过一本书末页即下一本扉页
// 2. 双页模式新书从右手页开始（必要时空白装订页）
// 3. 目录点击翻到对应书开头，顶部书名联动
import { chromium } from "playwright";

const BASE = "http://localhost:3000";

function makeBook(id, title, finishDate, noteCount, reviewLen) {
  const notes = Array.from({ length: noteCount }, (_, i) => ({
    id: `${id}-n${i}`,
    bookId: id,
    quoteContent: `《${title}》第${i + 1}条书摘。` + "这是一段用来撑起分页的摘录文本，重复以增加行数。".repeat(6),
    pageNumber: i + 12,
    thoughtContent: `想法${i + 1}：这本书的这段话很有启发。`.repeat(3),
    createdAt: `2025-01-0${(i % 9) + 1}T10:00:00Z`,
  }));
  return {
    id,
    title,
    author: `作者${id}`,
    publisher: `出版社${id}`,
    coverUrl: "",
    description: `《${title}》的简介。` + "内容简介文本用于占据简介分节。".repeat(8),
    doubanUrl: "",
    rating: 8,
    status: "读完",
    startDate: finishDate.slice(0, 4) + "-01-01",
    finishDate,
    reviewContent: `《${title}》书评开头。` + "书评正文文本用于占据书评分节并跨页。".repeat(reviewLen),
    notes,
    updatedAt: Date.now(),
  };
}

const books = [
  makeBook("vol-a", "甲书连续性测试", "2025-03-10", 4, 10),
  makeBook("vol-b", "乙书连续性测试", "2025-06-20", 5, 12),
  makeBook("vol-c", "丙书连续性测试", "2024-11-05", 3, 9),
];

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const fails = [];
const ok = (name) => console.log("  ✓", name);
const bad = (name, extra) => { fails.push(name); console.log("  ✗", name, extra ?? ""); };

await page.goto(BASE + "/reading-journal", { waitUntil: "networkidle" });

// ── 种入三本书 + 清空进度/lastBookId，同会话内 reload 生效 ──
await page.evaluate(async (data) => {
  // 若旧库缺 meta store，则升一版补齐（应用以 version 1 打开，升级须在其之前完成）
  const probe = await new Promise((res) => {
    const req = indexedDB.open("reading-journal");
    req.onsuccess = () => { const v = req.result.version; req.result.close(); res(v); };
    req.onerror = () => res(0);
  });
  const db = await new Promise((res, rej) => {
    const req = indexedDB.open("reading-journal", probe + 1);
    req.onupgradeneeded = () => {
      const d = req.result;
      if (!d.objectStoreNames.contains("books")) d.createObjectStore("books", { keyPath: "id" });
      if (!d.objectStoreNames.contains("meta")) d.createObjectStore("meta");
    };
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
  await new Promise((res, rej) => {
    const tx = db.transaction("books", "readwrite");
    for (const b of data.books) tx.objectStore("books").put(b);
    tx.objectStore("meta").put({}, "progress");
    tx.objectStore("meta").put(data.books[0].id, "lastBookId");
    tx.oncomplete = res;
    tx.onerror = () => rej(tx.error);
  });
}, { books });
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(1200);

// 页面文本读取（page-flip 隐藏页 innerText 不可见 → 用 textContent）
const pageTexts = () =>
  page.evaluate(() => Array.from(document.querySelectorAll(".rj-page")).map((p) => p.textContent || ""));
const visiblePageCount = () => page.evaluate(() => document.querySelectorAll(".rj-page").length);

console.log("总页数（DOM）:", await visiblePageCount());
const texts = await pageTexts();
const total = texts.length;

// ── 每本书扉页 = 含书名大标题 + 「著」的第一页；核对起始索引与右手页规则 ──
const startIdx = {};
for (const b of books) {
  const idx = texts.findIndex((t) => t.includes(b.title) && t.includes("著") && t.includes("简介"));
  startIdx[b.id] = idx;
  console.log(`${b.title} 起始页索引:`, idx);
  if (idx < 0) bad("扉页存在 " + b.title);
  else ok("扉页存在 " + b.title);
}
if (startIdx["vol-b"] % 2 === 1 && startIdx["vol-c"] % 2 === 1) ok("新书均从右手页（奇数索引）开始");
else bad("右手页规则", JSON.stringify(startIdx));

// ── 连续性：甲书末页的下一页应是乙书扉页（或乙书扉页前的空白装订页） ──
const lastA = startIdx["vol-b"] - 1; // 甲书最后一页（乙扉页前）
const tA = texts[lastA] || "";
const tB = texts[startIdx["vol-b"]] || "";
if (tA.includes("甲书连续性测试") && !tA.includes("乙书连续性测试")) ok("甲书末页仍是甲书内容");
else bad("甲书末页归属", tA.slice(0, 60));
if (startIdx["vol-b"] === lastA + 2) {
  const blank = texts[lastA + 1];
  if (blank !== undefined && blank.trim() === "" || (blank || "").includes("卷")) ok("甲乙之间有空白装订页");
  else bad("空白装订页", JSON.stringify((blank || "").slice(0, 40)));
}

// ── 翻页跨书：从甲书第一页一路翻到乙书扉页，顶部书名联动 ──
const nextBtn = page.getByRole("button", { name: "下一页" });
await page.evaluate(() => window.scrollTo(0, 0));
// 直接用键盘翻到甲书起始页 0 → 依次翻到乙书起始页
const targetIdx = startIdx["vol-b"];
for (let i = 0; i < targetIdx + 1; i++) {
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(200);
}
await page.waitForTimeout(1000);
const headerText = await page.evaluate(() => document.querySelector("header")?.textContent || "");
if (headerText.includes("乙书连续性测试")) ok("翻过甲书后顶部书名联动为乙书");
else bad("顶部书名联动", headerText.slice(0, 80));

// ── 目录点击 → 翻到丙书开头 ──
await page.getByRole("button", { name: "目录" }).click();
await page.waitForTimeout(300);
// 展开年份分组（丙书 2024 → 需展开 2024；默认展开第一个年份组）
await page.getByRole("button", { name: /^2024/ }).click();
await page.waitForTimeout(300);
await page.getByRole("button", { name: /丙书连续性测试/ }).click();
await page.waitForTimeout(1200);
const tocHeader = await page.evaluate(() => document.querySelector("header")?.textContent || "");
const currentSpreadFirst = await page.evaluate(() => {
  // 读取当前可见 spread 左页索引：通过 page-flip 暴露较难，改从目录高亮判断
  const active = document.querySelector("aside button[style*='border-left']");
  return active ? active.textContent : "";
});
if (tocHeader.includes("丙书连续性测试")) ok("目录点击后顶部书名联动为丙书");
else bad("目录跳转联动", tocHeader.slice(0, 80));
// 丙书起始页索引 = startIdx["vol-c"]；确认高亮项是丙书
if (currentSpreadFirst.includes("丙书连续性测试")) ok("目录高亮为丙书");
else bad("目录高亮", currentSpreadFirst);

// ── 页脚页码连续：全局页码 1..N ──
const footers = await page.evaluate(() =>
  Array.from(document.querySelectorAll(".rj-page")).map((p) => {
    const m = (p.textContent || "").match(/-?\s*(\d+)\s*\/\s*(\d+)/);
    return m ? [Number(m[1]), Number(m[2])] : null;
  }),
);
if (footers[0] && footers[total - 1] && footers[total - 1][1] === total) ok("总页数页码一致 " + total);
else bad("页码一致性", JSON.stringify([footers[0], footers[total - 1], total]));

console.log(fails.length ? `\nFAILED: ${fails.length}` : "\nALL PASSED");
await browser.close();
process.exit(fails.length ? 1 : 0);
