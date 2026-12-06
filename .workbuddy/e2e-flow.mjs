// E2E：跨页隔断 + 续上页标记验证
// 1. 想法卡片按行跨页拆分（不再整卡挪页）
// 2. 「续上页」只出现在真实翻页断点（页面文本开头），不再夹在同页中间
import { chromium } from "playwright";

const book = {
  id: "flow-test",
  title: "跨页隔断测试书",
  author: "测试作者",
  publisher: "测试出版社",
  coverUrl: "",
  description: "简介文本。" + "简介内容持续填充用于跨页测试。".repeat(60),
  doubanUrl: "",
  rating: 9,
  status: "读完",
  startDate: "2025-02-01",
  finishDate: "2025-04-15",
  reviewContent: "书评开头。" + "书评正文持续填充用于跨页测试。".repeat(70),
  notes: Array.from({ length: 6 }, (_, i) => ({
    id: `fn-${i}`,
    bookId: "flow-test",
    quoteContent: `第${i + 1}条书摘。` + "书摘原文持续填充用于跨页拆分测试。".repeat(14),
    pageNumber: i + 30,
    thoughtContent: `想法${i + 1}。` + "想法内容持续填充用于跨页拆分测试。".repeat(16),
    createdAt: "2025-03-01T10:00:00Z",
  })),
  updatedAt: Date.now(),
};

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const fails = [];
const ok = (n) => console.log("  ✓", n);
const bad = (n, x) => { fails.push(n); console.log("  ✗", n, x ?? ""); };

await page.goto("http://localhost:3000/reading-journal", { waitUntil: "networkidle" });
await page.evaluate(async (b) => {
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
    tx.objectStore("books").put(b);
    tx.objectStore("meta").put({}, "progress");
    tx.objectStore("meta").put(b.id, "lastBookId");
    tx.oncomplete = res;
    tx.onerror = () => rej(tx.error);
  });
}, book);
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(1200);

const texts = await page.evaluate(() =>
  Array.from(document.querySelectorAll(".rj-page")).map((p) => p.textContent || ""),
);
console.log("总页数:", texts.length);
if (texts.length < 6) bad("分页产出页数过少", String(texts.length));

// 1) 想法卡片跨页拆分：想法片段应出现在 ≥2 页（想法1文本很长）
const thoughtPages = texts.filter((t) => t.includes("想法内容持续填充")).length;
if (thoughtPages >= 4) ok(`想法内容分布在 ${thoughtPages} 页（跨页拆分生效）`);
else bad("想法未跨页拆分", `仅 ${thoughtPages} 页`);

// 2) 书摘跨页拆分：书摘原文分布在多页
const quotePages = texts.filter((t) => t.includes("书摘原文持续填充")).length;
if (quotePages >= 4) ok(`书摘原文分布在 ${quotePages} 页`);
else bad("书摘未跨页拆分", `仅 ${quotePages} 页`);

// 3) 「续上页」只在页面开头出现（真实翻页断点）
let markerMid = 0, markerTop = 0;
for (const t of texts) {
  if (!t.includes("续上页")) continue;
  if (t.startsWith("· 续上页 ·")) markerTop++;
  else markerMid++;
}
if (markerMid === 0) ok(`续上页均位于页首（${markerTop} 处）`);
else bad("续上页出现在页面中间", `${markerMid} 处`);

// 4) 无溢出：页面 scrollHeight 不超过页面可视高度
const overflow = await page.evaluate(() => {
  return Array.from(document.querySelectorAll(".rj-page"))
    .map((p, i) => ({ i, sh: p.querySelector("div")?.scrollHeight ?? 0, ch: p.clientHeight }))
    .filter((x) => x.sh > x.ch - 40);
});
if (overflow.length === 0) ok("无内容溢出");
else bad("疑似溢出", JSON.stringify(overflow.slice(0, 3)));

console.log(fails.length ? `\nFAILED: ${fails.length}` : "\nALL PASSED");
await browser.close();
process.exit(fails.length ? 1 : 0);
