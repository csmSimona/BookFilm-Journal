/**
 * 阅读手账 → 单文件 HTML 导出。
 * 产出完全自包含的 .html（内联 CSS / 搜索索引 / 目录交互脚本，零外部依赖），
 * 可直接双击打开、发送到手机浏览器打开，适配桌面与移动端各种尺寸。
 * 视觉与 EPUB 导出同源：标识样式（markers.ts）、段落结构、手写字体（可选 base64 内嵌）。
 */

import type { JournalBook } from "./types";
import { cleanRichText } from "./text";
import {
  effectiveGlyphChar,
  effectiveMarkerColor,
  markerChar,
  markerDef,
  type MarkerSelection,
} from "./markers";
import { escapeHtml, iconParagraphs, markerCss, paragraphs, shortDate, stars } from "./export-epub";
import { sortBooks, type TocOrder } from "./merge";

const ACCENT = "#3E5F55";
const INK = "#252A2B";
const SOFT = "#858B8C";
const GOLD = "#E8A93C";
const REVIEW_BLUE = "#2E5674";

/** ArrayBuffer → base64（分块避免 call stack 溢出） */
function bufToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

/** 单本书的正文（结构与 EPUB 章节同源；块级元素带 id 供搜索定位） */
function bookSectionHtml(book: JournalBook, index: number, markers: MarkerSelection): string {
  const notes = book.notes.filter(
    (n) => cleanRichText(n.quoteContent).trim() || cleanRichText(n.thoughtContent).trim(),
  );
  const date = shortDate(book.finishDate || book.startDate);
  const dateLabel = book.finishDate ? "读完日期" : "开始日期";
  const starText = stars(book.rating);
  const parts: string[] = [];

  parts.push(`<div class="cover">`);
  if (book.coverUrl) {
    parts.push(
      `  <img src="${escapeHtml(book.coverUrl)}" alt="${escapeHtml(book.title)}" loading="lazy" onerror="this.style.display='none'" />`,
    );
  } else {
    parts.push(`  <div class="cover-placeholder">${escapeHtml(book.title)}</div>`);
  }
  parts.push(`</div>`);

  parts.push(
    `<h2>${escapeHtml(book.title)}${
      book.doubanUrl
        ? `\n  <a class="douban" href="${escapeHtml(book.doubanUrl)}" target="_blank" rel="noopener noreferrer">在豆瓣查看 ↗</a>`
        : ""
    }</h2>`,
  );
  parts.push(`<div class="rule"></div>`);
  if (book.author) parts.push(`<p class="info">${escapeHtml(book.author)} 著</p>`);
  if (book.publisher) parts.push(`<p class="info">${escapeHtml(book.publisher)} 出版</p>`);
  if (date) parts.push(`<p class="info"><b>${escapeHtml(dateLabel)}：</b>${escapeHtml(date)}</p>`);
  if (starText) {
    parts.push(
      `<p class="info"><b>评分：</b><span class="stars">${starText}</span> ${book.rating!.toFixed(1)}</p>`,
    );
  }

  const intro = cleanRichText(book.description).trim();
  if (intro) {
    parts.push(sectionHeader("ABOUT · 简介"));
    parts.push(paragraphs(intro, "intro"));
  }

  if (notes.length > 0) {
    parts.push(sectionHeader(`NOTES · 书摘（${notes.length}）`));
    for (let j = 0; j < notes.length; j++) {
      const note = notes[j];
      const quote = cleanRichText(note.quoteContent);
      const thought = cleanRichText(note.thoughtContent);
      if (quote.trim()) {
        const pageNo = note.pageNumber ? `<span class="pageno">P.${note.pageNumber}</span>` : "";
        const qDef = markerDef(markers.quote);
        const qChar =
          markers.quote === "glyph" ? effectiveGlyphChar(markers, "quote") : markerChar(qDef, "quote");
        const qIcon = qDef.mode === "icon" ? { cls: "q-icon", label: qChar } : null;
        parts.push(
          `<blockquote class="quote" id="b${index}n${j}">${iconParagraphs(quote, "q-para", qIcon)}${pageNo}</blockquote>`,
        );
      }
      if (thought.trim()) {
        const tDef = markerDef(markers.thought);
        const tChar =
          markers.thought === "glyph" ? effectiveGlyphChar(markers, "thought") : markerChar(tDef, "thought");
        const tIcon = tDef.mode === "icon" ? { cls: "t-icon", label: tChar } : null;
        parts.push(
          `<div class="thought" id="b${index}n${j}t">${iconParagraphs(thought, "t-para", tIcon)}</div>`,
        );
      }
    }
  }

  const review = cleanRichText(book.reviewContent).trim();
  if (review) {
    parts.push(sectionHeader("REVIEW · 书评"));
    parts.push(`<div id="b${index}rev">${paragraphs(review, "review")}</div>`);
  }

  parts.push(`<p class="end">· END ·</p>`);
  return parts.join("\n    ");
}

function sectionHeader(label: string): string {
  return `<div class="section"><span class="section-label">${escapeHtml(label)}</span></div>`;
}

/** 搜索索引：书摘/想法/书评/简介/书名/作者，供内嵌 JS 检索 */
function searchIndexJson(books: JournalBook[]): string {
  const idx = books.map((b, i) => {
    const items: { id: string; type: string; text: string }[] = [];
    const notes = b.notes.filter(
      (n) => cleanRichText(n.quoteContent).trim() || cleanRichText(n.thoughtContent).trim(),
    );
    notes.forEach((n, j) => {
      const quote = cleanRichText(n.quoteContent).trim();
      const thought = cleanRichText(n.thoughtContent).trim();
      const text = [quote, thought].filter(Boolean).join("\n");
      if (text) items.push({ id: `b${i}n${j}`, type: "书摘", text });
    });
    const intro = cleanRichText(b.description).trim();
    if (intro) items.push({ id: `b${i}`, type: "简介", text: intro });
    const review = cleanRichText(b.reviewContent).trim();
    if (review) items.push({ id: `b${i}rev`, type: "书评", text: review });
    return { i, title: b.title, author: b.author, items };
  });
  // </ 转义防止提前闭合 script 标签
  return JSON.stringify(idx).replace(/<\//g, "<\\/");
}

const JOURNAL_HTML_CSS = (
  embedFont: boolean,
  markers: MarkerSelection,
  fontData: ArrayBuffer | null,
  handStack: string,
  defaultFont: string,
): string => `
:root {
  --ink: ${INK};
  --accent: ${ACCENT};
  --soft: ${SOFT};
  --gold: ${GOLD};
  --review: ${REVIEW_BLUE};
  --line: rgba(37, 42, 43, 0.16);
  --rj-font: ${defaultFont};
}
${embedFont && fontData ? `@font-face {
  font-family: "HandJournal";
  src: url(data:font/ttf;base64,${bufToBase64(fontData)}) format("truetype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}` : ""}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  background: #F3F1EC;
  color: var(--ink);
  font-family: var(--rj-font);
  line-height: 1.9;
}

/* ── 顶栏 ─────────────────────────────── */
.topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: rgba(253, 252, 250, 0.96);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--line);
}
.topbar button {
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 17px;
  color: var(--accent);
  background: none;
  border: 1px solid var(--line);
  border-radius: 3px;
  cursor: pointer;
}
.topbar .title {
  flex-shrink: 0;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: var(--accent);
}
.topbar input {
  flex: 1;
  min-width: 0;
  height: 34px;
  padding: 0 12px;
  font-size: 13.5px;
  font-family: inherit;
  color: var(--ink);
  background: #FFFFFF;
  border: 1px solid var(--line);
  border-radius: 3px;
  outline: none;
}
.topbar input:focus { border-color: var(--accent); }

/* ── 搜索结果 ─────────────────────────── */
.search-panel {
  position: fixed;
  top: 56px;
  left: 0;
  right: 0;
  z-index: 19;
  max-height: 46vh;
  overflow-y: auto;
  background: #FDFCFA;
  border-bottom: 1px solid var(--line);
  box-shadow: 0 12px 32px rgba(37, 42, 43, 0.14);
  display: none;
}
.search-panel.open { display: block; }
.search-panel .hit {
  padding: 10px 16px;
  border-bottom: 1px solid rgba(37, 42, 43, 0.07);
  cursor: pointer;
}
.search-panel .hit:active, .search-panel .hit:hover { background: rgba(62, 95, 85, 0.06); }
.search-panel .hit .meta {
  font-size: 11px;
  color: var(--soft);
  letter-spacing: 0.05em;
  margin-bottom: 2px;
}
.search-panel .hit .meta b { color: var(--accent); font-weight: 600; }
.search-panel .hit .snippet { font-size: 12.5px; color: var(--ink); line-height: 1.7; }
.search-panel .hit mark { background: rgba(232, 169, 60, 0.35); color: inherit; padding: 0 1px; border-radius: 2px; }
.search-panel .empty { padding: 18px 16px; font-size: 12.5px; color: var(--soft); text-align: center; }

/* ── 目录抽屉 ─────────────────────────── */
.mask {
  position: fixed;
  inset: 0;
  z-index: 29;
  background: rgba(37, 42, 43, 0.3);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.18s ease;
}
.mask.open { opacity: 1; pointer-events: auto; }
.drawer {
  position: fixed;
  top: 0;
  bottom: 0;
  left: 0;
  z-index: 30;
  width: 300px;
  max-width: 82vw;
  overflow-y: auto;
  background: #FDFCFA;
  border-right: 1px solid var(--line);
  transform: translateX(-102%);
  transition: transform 0.22s ease;
  padding: 18px 0 30px;
}
.drawer.open { transform: translateX(0); }
.drawer h3 {
  margin: 0;
  padding: 0 14px 10px 20px;
  font-size: 13px;
  letter-spacing: 0.2em;
  color: var(--accent);
  border-bottom: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
#toc-order {
  font-size: 10px;
  letter-spacing: 0.05em;
  color: var(--soft);
  background: transparent;
  border: 1px solid var(--line);
  border-radius: 3px;
  padding: 3px 7px;
  cursor: pointer;
  flex-shrink: 0;
  letter-spacing: 0.08em;
}
#toc-order:hover { color: var(--accent); border-color: var(--accent); }
.drawer .year {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 15px 20px;
  margin-top: 4px;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: #3D4446;
  background: rgba(62, 95, 85, 0.05);
  cursor: pointer;
  user-select: none;
}
.drawer .year:active, .drawer .year:hover { background: rgba(62, 95, 85, 0.11); }
.drawer .year .arrow {
  flex-shrink: 0;
  font-size: 12px;
  transition: transform 0.15s ease;
  transform-origin: center;
}
.drawer .group.collapsed .year .arrow { transform: rotate(-90deg); }
.drawer .group.collapsed a { display: none; }
.drawer a {
  display: block;
  padding: 8px 20px;
  font-size: 13px;
  color: var(--ink);
  text-decoration: none;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.drawer a:active, .drawer a:hover { background: rgba(62, 95, 85, 0.07); color: var(--accent); }

/* ── 字体切换面板 ─────────────────────── */
.font-panel {
  position: fixed;
  top: 56px;
  right: 10px;
  z-index: 21;
  width: 262px;
  max-width: calc(100vw - 20px);
  padding: 12px;
  background: #FDFCFA;
  border: 1px solid var(--line);
  box-shadow: 0 12px 32px rgba(37, 42, 43, 0.16);
  display: none;
}
.font-panel.open { display: block; }
.font-panel .fp-title {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--accent);
  margin-bottom: 8px;
}
.font-panel .fp-note {
  font-size: 10.5px;
  color: var(--soft);
  letter-spacing: 0.03em;
  line-height: 1.6;
  margin-bottom: 8px;
}
.font-panel .fp-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 7px 10px;
  margin-bottom: 6px;
  font-size: 13.5px;
  font-family: inherit;
  color: var(--ink);
  background: #FFFFFF;
  border: 1px solid var(--line);
  cursor: pointer;
}
.font-panel .fp-item:last-child { margin-bottom: 0; }
.font-panel .fp-item.active { border-color: var(--accent); background: rgba(62, 95, 85, 0.08); }
.font-panel .fp-item .lbl { flex-shrink: 0; font-size: 11px; color: var(--soft); letter-spacing: 0.05em; }
.font-panel .fp-item.active .lbl { color: var(--accent); font-weight: 600; }

/* ── 正文 ─────────────────────────────── */
main { max-width: 720px; margin: 0 auto; padding: 22px 16px 70px; }
.head-sheet {
  background: #FDFCFA;
  border: 1px solid var(--line);
  padding: 26px 24px;
  margin-bottom: 24px;
}
.head-sheet h1 {
  margin: 0 0 4px;
  font-size: 1.6em;
  letter-spacing: 0.06em;
  color: var(--accent);
}
.head-sheet p { margin: 0.3em 0; font-size: 0.85em; color: var(--soft); letter-spacing: 0.05em; }
section.book {
  background: #FDFCFA;
  border: 1px solid var(--line);
  padding: 26px 24px;
  margin-bottom: 24px;
  scroll-margin-top: 64px;
}
h2 {
  margin: 0.4em 0 0;
  font-size: 1.45em;
  font-weight: 600;
  line-height: 1.4;
  word-break: break-word;
}
h2 .douban {
  font-size: 0.6em;
  font-weight: 400;
  color: var(--accent);
  text-decoration: underline;
  margin-left: 0.5em;
  white-space: nowrap;
}
.rule { border-bottom: 1.5px dashed rgba(37, 42, 43, 0.32); margin: 0.9em 0 0.5em; }
p.info { font-size: 0.92em; color: #3D4446; margin: 0.35em 0; letter-spacing: 0.04em; }
p.info b { color: var(--ink); }
.stars { color: var(--gold); letter-spacing: 0.15em; }
div.cover { text-align: left; margin-bottom: 1em; }
div.cover img {
  max-width: 150px;
  width: 42%;
  box-shadow: 0 6px 18px rgba(37, 42, 43, 0.15);
}
div.cover-placeholder {
  display: inline-block;
  width: 8em;
  height: 11.5em;
  line-height: 11.5em;
  text-align: center;
  background: #EEF0EF;
  color: var(--soft);
  font-size: 0.8em;
}
div.section {
  border-bottom: 1.5px solid rgba(62, 95, 85, 0.45);
  padding-bottom: 0.35em;
  margin: 1.8em 0 0.9em;
}
span.section-label {
  font-size: 0.78em;
  letter-spacing: 0.28em;
  color: var(--accent);
  font-weight: 600;
}
p.intro { font-size: 0.9em; color: var(--soft); margin: 0.5em 0; text-align: justify; }
blockquote.quote { margin: 1em 0; padding: 0; border: none; font-size: 1em; color: var(--ink); scroll-margin-top: 64px; }
blockquote.quote .q-para { margin: 0.45em 0; text-align: justify; }
blockquote.quote .pageno {
  display: block;
  text-align: right;
  font-size: 0.72em;
  color: var(--soft);
  letter-spacing: 0.1em;
}
div.thought {
  background: rgba(62, 95, 85, 0.06);
  border-left: 3px solid rgba(62, 95, 85, 0.55);
  padding: 10px 14px;
  margin: 12px 0;
  scroll-margin-top: 64px;
}
div.thought p { margin: 0; font-size: 0.9em; color: var(--accent); text-align: justify; }
p.review { font-size: 0.95em; color: var(--review); margin: 0.5em 0; text-align: justify; }
div[id$="rev"] { scroll-margin-top: 64px; }
p.end {
  text-align: center;
  font-size: 0.78em;
  letter-spacing: 0.4em;
  color: var(--soft);
  margin-top: 2.4em;
}

/* 书摘/想法标识（与 EPUB markerCss 同一函数生成） */
${markerCss("quote", markers.quote, effectiveMarkerColor(markers, "quote"))}
${markerCss("thought", markers.thought, effectiveMarkerColor(markers, "thought"))}

/* ── 移动端适配 ───────────────────────── */
@media (max-width: 600px) {
  .topbar { padding: 8px 10px; gap: 8px; }
  .topbar .title { display: none; }
  .topbar input { height: 32px; font-size: 13px; }
  main { padding: 14px 10px 50px; }
  .head-sheet, section.book { padding: 20px 15px; margin-bottom: 16px; }
  h2 { font-size: 1.22em; }
  div.cover img { max-width: 118px; width: 36%; }
  .search-panel { top: 51px; }
}
@media (max-width: 360px) {
  section.book { padding: 16px 12px; }
  div.cover img { max-width: 100px; }
}
`;

const JOURNAL_HTML_JS = (
  indexJson: string,
  hasEntries: boolean,
  handStack: string,
  embedFont: boolean,
  initialDesc: boolean,
): string => `
(function () {
  var INDEX = ${indexJson};
  var panel = document.getElementById("search-panel");
  var input = document.getElementById("search-input");
  var mask = document.getElementById("mask");
  var drawer = document.getElementById("drawer");

  /* ── 字体切换 ── */
  var FONTS = {
    hand: { stack: ${JSON.stringify(handStack)}, label: "手写体" },
    song: { stack: 'Georgia, "Songti SC", "Noto Serif SC", SimSun, serif', label: "宋体" },
    hei: { stack: '-apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif', label: "黑体" },
    kai: { stack: '"Kaiti SC", STKaiti, KaiTi, "FZKai-Z03S", serif', label: "楷体" }
  };
  var fontPanel = document.getElementById("font-panel");
  var fontBtn = document.getElementById("font-btn");
  var fontNote = document.getElementById("font-note");
  ${embedFont ? "" : `if (fontNote) fontNote.style.display = "block";`}
  function applyFont(id) {
    var f = FONTS[id] || FONTS.hand;
    document.documentElement.style.setProperty("--rj-font", f.stack);
    try { localStorage.setItem("rj-export-font", id); } catch (e) {}
    var items = fontPanel.querySelectorAll(".fp-item");
    for (var i = 0; i < items.length; i++) {
      items[i].classList.toggle("active", items[i].getAttribute("data-font") === id);
    }
  }
  (function restoreFont() {
    var saved = null;
    try { saved = localStorage.getItem("rj-export-font"); } catch (e) {}
    applyFont(saved || "hand");
  })();
  fontBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    fontPanel.classList.toggle("open");
    panel.classList.remove("open");
  });
  fontPanel.addEventListener("click", function (e) {
    var item = e.target.closest(".fp-item");
    if (!item) return;
    applyFont(item.getAttribute("data-font"));
    fontPanel.classList.remove("open");
  });
  document.addEventListener("click", function (e) {
    if (fontPanel.classList.contains("open") && !fontPanel.contains(e.target) && e.target !== fontBtn) {
      fontPanel.classList.remove("open");
    }
  });

  document.getElementById("toc-btn").addEventListener("click", function () {
    drawer.classList.add("open");
    mask.classList.add("open");
  });
  mask.addEventListener("click", function () {
    drawer.classList.remove("open");
    mask.classList.remove("open");
  });
  drawer.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest(".year")) {
      var group = e.target.closest(".group");
      if (group) group.classList.toggle("collapsed");
      return;
    }
    if (e.target.tagName === "A") {
      drawer.classList.remove("open");
      mask.classList.remove("open");
    }
  });

  /* 目录排序切换：旧→新 / 新→旧（「未分类」固定最后），偏好存 localStorage */
  var orderBtn = document.getElementById("toc-order");
  /* 初始方向：优先用本机保存的偏好，否则用导出时的排序方向 */
  var descOrder = ${initialDesc ? "true" : "false"};
  var savedTocOrder = null;
  try { savedTocOrder = localStorage.getItem("rj-export-toc-order"); } catch (err) {}
  if (savedTocOrder != null) descOrder = savedTocOrder === "desc";
  function applyTocOrder(desc) {
    var groups = Array.prototype.slice.call(drawer.querySelectorAll(".group"));
    var tail = [];
    var rest = [];
    groups.forEach(function (g) {
      if (g.getAttribute("data-year") === "na") tail.push(g);
      else rest.push(g);
    });
    /* 按原始序号纯排序（幂等），不依赖当前 DOM 顺序 */
    rest.sort(function (a, b) {
      return Number(a.getAttribute("data-year")) - Number(b.getAttribute("data-year"));
    });
    if (desc) rest.reverse();
    rest.concat(tail).forEach(function (g) {
      var links = Array.prototype.slice.call(g.querySelectorAll("a"));
      links.sort(function (a, b) {
        return Number(a.getAttribute("data-ord")) - Number(b.getAttribute("data-ord"));
      });
      if (desc) links.reverse();
      links.forEach(function (a) { g.appendChild(a); });
      drawer.appendChild(g);
    });
    tail.forEach(function (g) { drawer.appendChild(g); });
    orderBtn.textContent = desc ? "\\u2193 新 \\u2192 旧" : "\\u2191 旧 \\u2192 新";
    orderBtn.title = desc
      ? "当前：从新到旧，点击切换为从旧到新"
      : "当前：从旧到新，点击切换为从新到旧";
  }
  applyTocOrder(descOrder);
  orderBtn.addEventListener("click", function () {
    descOrder = !descOrder;
    try { localStorage.setItem("rj-export-toc-order", descOrder ? "desc" : "asc"); } catch (err) {}
    applyTocOrder(descOrder);
  });

  ${hasEntries ? `
  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function snippet(text, q) {
    var lower = text.toLowerCase();
    var pos = lower.indexOf(q);
    if (pos < 0) return esc(text.slice(0, 80));
    var start = Math.max(0, pos - 24);
    var end = Math.min(text.length, pos + q.length + 40);
    var out = (start > 0 ? "…" : "") + esc(text.slice(start, pos)) +
      "<mark>" + esc(text.slice(pos, pos + q.length)) + "</mark>" +
      esc(text.slice(pos + q.length, end)) + (end < text.length ? "…" : "");
    return out;
  }
  function closePanel() { panel.classList.remove("open"); }
  input.addEventListener("input", function () {
    var q = input.value.trim().toLowerCase();
    if (!q) { closePanel(); return; }
    var hits = [];
    for (var b = 0; b < INDEX.length; b++) {
      var book = INDEX[b];
      if ((book.title || "").toLowerCase().indexOf(q) >= 0 || (book.author || "").toLowerCase().indexOf(q) >= 0) {
        hits.push({ id: "b" + book.i, type: "书目", book: book.title, text: book.title + (book.author ? " · " + book.author : "") });
      }
      for (var k = 0; k < book.items.length; k++) {
        var it = book.items[k];
        if (it.text.toLowerCase().indexOf(q) >= 0) {
          hits.push({ id: it.id, type: it.type, book: book.title, text: it.text });
        }
      }
      if (hits.length >= 40) break;
    }
    if (!hits.length) {
      panel.innerHTML = '<div class="empty">没有找到「' + esc(input.value.trim()) + '」相关内容</div>';
      panel.classList.add("open");
      return;
    }
    var html = "";
    for (var h = 0; h < Math.min(hits.length, 40); h++) {
      var hit = hits[h];
      var lines = hit.text.split("\\n").filter(function (l) { return l.toLowerCase().indexOf(q) >= 0; });
      var body = snippet(lines.length ? lines.join(" / ") : hit.text, q);
      html += '<div class="hit" data-target="' + hit.id + '"><div class="meta"><b>' +
        esc(hit.book) + "</b> · " + hit.type + '</div><div class="snippet">' + body + "</div></div>";
    }
    panel.innerHTML = html;
    panel.classList.add("open");
  });
  panel.addEventListener("click", function (e) {
    var hit = e.target.closest(".hit");
    if (!hit) return;
    closePanel();
    jump(hit.getAttribute("data-target"));
  });
  ` : `
  input.addEventListener("input", function () {
    if (input.value.trim()) {
      panel.innerHTML = '<div class="empty">本文没有可检索的内容</div>';
      panel.classList.add("open");
    } else { panel.classList.remove("open"); }
  });
  `}

  function jump(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ block: "start" });
    el.classList.remove("flash");
    void el.offsetWidth;
    el.classList.add("flash");
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closePanel(); drawer.classList.remove("open"); mask.classList.remove("open"); fontPanel.classList.remove("open"); }
  });
})();
`;

/**
 * 构建整本阅读手账的单文件 HTML 字符串。
 * 书籍章节按传入数组顺序装订（调用方传展示顺序，即当前排序方向下的顺序）。
 * @param options.fontData 手写字体二进制（非 null 时 base64 内嵌）
 * @param options.markers 书摘/想法前标识样式（默认文本徽标）
 * @param options.order 导出时的排序方向（作为导出文件内目录排序的初始方向）
 */
export function buildJournalHtml(
  books: JournalBook[],
  options: {
    fontData?: ArrayBuffer | null;
    markers?: MarkerSelection;
    order?: TocOrder;
  } = {},
): string {
  const markers = options.markers ?? { quote: "badge", thought: "badge" };
  const fontData = options.fontData ?? null;
  const embedFont = !!fontData;
  // 手写体栈：内嵌时走 base64 字体，否则回退系统衬线（面板里会有提示）
  const handStack = embedFont
    ? `"HandJournal", Georgia, "Songti SC", "Noto Serif SC", serif`
    : `Georgia, "Songti SC", "Noto Serif SC", serif`;
  const defaultFont = handStack;
  const dateText = new Date().toLocaleDateString("zh-CN");

  const sections = books
    .map((book, i) => `  <section class="book" id="b${i}">\n    ${bookSectionHtml(book, i, markers)}\n  </section>`)
    .join("\n");

  // data-ord 取「旧→新」规范序号（与传入数组方向无关），保证导出文件内排序切换语义稳定
  const ordMap = new Map(sortBooks(books).map((b, i) => [b.id, i]));

  // 目录（按传入顺序分组——即当前展示顺序；年份行可点击展开/收起；data-year/data-ord 供运行时排序切换）
  const groups: { year: string; raw: string; books: string[] }[] = [];
  books.forEach((b, i) => {
    const ord = ordMap.get(b.id) ?? i;
    const year = (b.finishDate || b.startDate || "").slice(0, 4) || "未分类";
    const label = /^\d{4}$/.test(year) ? year + " 年" : year;
    const raw = /^\d{4}$/.test(year) ? year : "na";
    const link = `<a href="#b${i}" data-ord="${ord}">${escapeHtml(b.title || "未命名")}</a>`;
    const last = groups[groups.length - 1];
    if (last && last.year === label) last.books.push(link);
    else groups.push({ year: label, raw, books: [link] });
  });
  const tocItems = groups.map(
    (g) => `<div class="group" data-year="${g.raw}">
    <div class="year"><span>${escapeHtml(g.year)}</span><span class="arrow">▾</span></div>
    ${g.books.join("\n    ")}
  </div>`,
  );

  const css = JOURNAL_HTML_CSS(embedFont, markers, fontData, handStack, defaultFont);
  const js = JOURNAL_HTML_JS(
    searchIndexJson(books),
    books.some((b) => b.notes.length || b.reviewContent.trim() || b.description.trim()),
    handStack,
    embedFont,
    options.order === "desc",
  );

  // 字体面板选项（预览文字以各自字体渲染）
  const fontItems: { id: string; label: string; stack: string }[] = [
    { id: "hand", label: "手写体", stack: handStack },
    { id: "song", label: "宋体", stack: 'Georgia, "Songti SC", "Noto Serif SC", SimSun, serif' },
    { id: "hei", label: "黑体", stack: '-apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif' },
    { id: "kai", label: "楷体", stack: '"Kaiti SC", STKaiti, KaiTi, "FZKai-Z03S", serif' },
  ];
  const fontPanelHtml = `<div id="font-panel" class="font-panel">
  <div class="fp-title">正文字体</div>
  <div id="font-note" class="fp-note" style="display:none">本文件未内嵌手写字体，选「手写体」时以系统衬线显示；重新导出勾选内嵌可获得手写效果。</div>
  ${fontItems
    .map(
      (f) =>
        `  <button type="button" class="fp-item" data-font="${f.id}"><span style="font-family:${f.stack.replace(/"/g, "&quot;")}">字体预览 · Reading 123</span><span class="lbl">${f.label}</span></button>`,
    )
    .join("\n  ")}
</div>`;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>阅读手账</title>
<style>${css}</style>
</head>
<body>
<header class="topbar">
  <button id="toc-btn" type="button" title="目录" aria-label="打开目录">☰</button>
  <span class="title">阅读手账</span>
  <input id="search-input" type="search" placeholder="搜索书摘 / 想法 / 书评…" autocomplete="off" enterkeyhint="search" />
  <button id="font-btn" type="button" title="切换字体" aria-label="切换字体">字</button>
</header>

${fontPanelHtml}

<div id="search-panel" class="search-panel"></div>
<div id="mask" class="mask"></div>
<nav id="drawer" class="drawer">
  <h3><span>目 录</span><button id="toc-order" type="button" title="切换目录排序">↑ 旧 → 新</button></h3>
  ${tocItems.join("\n  ")}
</nav>

<main>
  <div class="head-sheet">
    <h1>阅读手账</h1>
    <p>READING JOURNAL · 共收录 ${books.length} 本书的阅读记录</p>
    <p>导出于 ${escapeHtml(dateText)}</p>
  </div>
${sections}
</main>

<script>${js}<\/script>
</body>
</html>`;
}

/**
 * 浏览器端一键导出：构建单文件 HTML 并触发下载 阅读手账.html。
 * @param options.embedFont 是否内嵌手写字体（base64，文件约增大 15MB）
 * @param options.markers 书摘/想法前标识样式
 */
export async function downloadJournalHtml(
  books: JournalBook[],
  options: { embedFont?: boolean; markers?: MarkerSelection; order?: TocOrder } = {},
): Promise<void> {
  let fontData: ArrayBuffer | null = null;
  if (options.embedFont) {
    try {
      const res = await fetch("/fonts/AaManYuShouXieTi3.ttf", { referrerPolicy: "no-referrer" });
      if (res.ok) fontData = await res.arrayBuffer();
    } catch {
      /* 字体获取失败不阻断导出 */
    }
  }
  const html = buildJournalHtml(books, { fontData, markers: options.markers, order: options.order });
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `阅读手账-${stamp}.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
