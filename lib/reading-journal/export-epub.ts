import JSZip from "jszip";
import type { JournalBook } from "./types";
import { cleanRichText } from "./text";
import { effectiveGlyphChar, effectiveMarkerColor, hexToRgba, markerChar, markerDef, type MarkerId, type MarkerSelection } from "./markers";

/**
 * 阅读手账 → EPUB 导出（纯前端）。
 * 结构：一卷书 = 一个章节，排版沿用阅读手账的手写笔记样式：
 * 封面 + 书名（豆瓣链接）+ 虚线信息块（作者/出版社/读完日期/金色星级）
 * + ABOUT/NOTES/REVIEW 分节标题 + 书摘 + 想法卡片（浅底墨绿竖线）+ 书评 + END。
 * 书摘/想法标识可配置（符号类：文本徽标/彩色 emoji/几何符号；样式类：斜体/加粗/下划线/荧光底色；或无），见 markers.ts。
 * 手写字体（AaManYuShouXieTi3）以 @font-face 嵌入 EPUB，支持内嵌字体的阅读器可还原样式
 * （微信读书等会忽略内嵌字体，属平台限制）。
 */

const ACCENT = "#3E5F55";
const INK = "#252A2B";
const SOFT = "#858B8C";
const GOLD = "#E8A93C";
const REVIEW_BLUE = "#2E5674";

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** 10 分制 → 5 星文本（支持半星取整显示） */
export function stars(rating: number | null | undefined): string {
  if (rating == null || !Number.isFinite(rating) || rating < 1 || rating > 10) return "";
  const value = Math.round(rating / 2);
  return "★".repeat(Math.max(1, Math.min(5, value))) + "☆".repeat(5 - Math.max(1, Math.min(5, value)));
}

export function shortDate(d: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d.slice(5).replace("-", ".") : d;
}

/** 文本 → <p> 段落（\n 分段，保留段内空行；去除首尾空白行，避免导出后段首多出空行） */
export function paragraphs(text: string, cls: string): string {
  const paras = text.trim().split("\n");
  return paras.map((p) => `<p class="${cls}">${escapeHtml(p) || "&nbsp;"}</p>`).join("\n      ");
}

/**
 * 文本 → 首段带图标的 <p> 段落（icon 类标识）。
 * 图标用内联 span（文本字形）而非 emoji：EPUB 阅读引擎对彩色 emoji 支持极不一致
 * （微信读书直接丢弃、多数引擎中 emoji 前置于块级 <p> 会独占一行），内联文本标记全平台可靠。
 * 首尾空白行已去除（导入文本常带前导换行，否则导出后标识/正文前会多出一行空白）。
 */
export function iconParagraphs(
  text: string,
  cls: string,
  icon: { cls: string; label: string } | null,
): string {
  const paras = text.trim().split("\n");
  return paras
    .map((p, i) => {
      const iconHtml = i === 0 && icon ? `<span class="${icon.cls}">${icon.label}</span>` : "";
      return `<p class="${cls}">${iconHtml}${escapeHtml(p) || "&nbsp;"}</p>`;
    })
    .join("\n      ");
}

function infoLine(label: string, value: string): string {
  return `<p class="info"><b>${escapeHtml(label)}：</b>${escapeHtml(value)}</p>`;
}

function sectionHeader(label: string): string {
  return `<div class="section"><span class="section-label">${escapeHtml(label)}</span></div>`;
}

/** 尝试下载封面；失败（防盗链/离线）返回 null，渲染时降级书名占位 */
async function fetchCover(url: string): Promise<{ data: ArrayBuffer; ext: string } | null> {
  try {
    const res = await fetch(url, { referrerPolicy: "no-referrer" });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "";
    const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : type.includes("gif") ? "gif" : "jpg";
    const data = await res.arrayBuffer();
    return data.byteLength > 512 ? { data, ext } : null;
  } catch {
    return null;
  }
}

function chapterXhtml(book: JournalBook, coverPath: string | null, markers: MarkerSelection): string {
  const notes = book.notes.filter((n) => cleanRichText(n.quoteContent).trim() || cleanRichText(n.thoughtContent).trim());
  const date = shortDate(book.finishDate || book.startDate);
  const dateLabel = book.finishDate ? "读完日期" : "开始日期";
  const starText = stars(book.rating);

  const parts: string[] = [];

  parts.push(`<div class="cover">`);
  if (coverPath) {
    parts.push(`  <img src="../${coverPath}" alt="${escapeHtml(book.title)}" />`);
  } else {
    parts.push(`  <div class="cover-placeholder">${escapeHtml(book.title)}</div>`);
  }
  parts.push(`</div>`);

  parts.push(
    `<h1>${escapeHtml(book.title)}${
      book.doubanUrl
        ? `\n  <a class="douban" href="${escapeHtml(book.doubanUrl)}">在豆瓣查看 ↗</a>`
        : ""
    }</h1>`,
  );
  parts.push(`<div class="rule"></div>`);
  if (book.author) parts.push(`<p class="info">${escapeHtml(book.author)} 著</p>`);
  if (book.publisher) parts.push(`<p class="info">${escapeHtml(book.publisher)} 出版</p>`);
  if (date) parts.push(infoLine(dateLabel, date));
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
    for (const note of notes) {
      const quote = cleanRichText(note.quoteContent);
      const thought = cleanRichText(note.thoughtContent);
      if (quote.trim()) {
        const pageNo = note.pageNumber ? `<span class="pageno">P.${note.pageNumber}</span>` : "";
        const qDef = markerDef(markers.quote);
        const qChar = markers.quote === "glyph" ? effectiveGlyphChar(markers, "quote") : markerChar(qDef, "quote");
        const qIcon = qDef.mode === "icon" ? { cls: "q-icon", label: qChar } : null;
        parts.push(`<blockquote class="quote">${iconParagraphs(quote, "q-para", qIcon)}${pageNo}</blockquote>`);
      }
      if (thought.trim()) {
        const tDef = markerDef(markers.thought);
        const tChar = markers.thought === "glyph" ? effectiveGlyphChar(markers, "thought") : markerChar(tDef, "thought");
        const tIcon = tDef.mode === "icon" ? { cls: "t-icon", label: tChar } : null;
        parts.push(`<div class="thought">${iconParagraphs(thought, "t-para", tIcon)}</div>`);
      }
    }
  }

  const review = cleanRichText(book.reviewContent).trim();
  if (review) {
    parts.push(sectionHeader("REVIEW · 书评"));
    parts.push(paragraphs(review, "review"));
  }

  // 每本书结束都收尾（不论有无书评）
  parts.push(`<p class="end">· END ·</p>`);

  return `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="zh-CN" lang="zh-CN">
<head>
  <title>${escapeHtml(book.title)}</title>
  <link rel="stylesheet" type="text/css" href="../css/journal.css" />
</head>
<body>
  <section class="book">
    ${parts.join("\n    ")}
  </section>
</body>
</html>`;
}

function titlePageXhtml(total: number, dateText: string): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="zh-CN" lang="zh-CN">
<head>
  <title>阅读手账</title>
  <link rel="stylesheet" type="text/css" href="../css/journal.css" />
</head>
<body>
  <section class="book title-page">
    <h1>阅读手账</h1>
    <div class="rule"></div>
    <p class="info">共收录 ${total} 本书的阅读记录</p>
    <p class="info">导出于 ${escapeHtml(dateText)}</p>
    <p class="end">· READING JOURNAL ·</p>
  </section>
</body>
</html>`;
}

/**
 * 书摘/想法标识的 EPUB CSS（按所选样式生成）。
 * - icon  类：生成前置符号 span（q-icon / t-icon）样式
 * - style 类：不加符号，直接给正文段落加文本样式（斜体/加粗/下划线/荧光底色）
 * - none：不输出
 */
export function markerCss(kind: "quote" | "thought", id: MarkerId, color: string): string {
  const def = markerDef(id);
  if (def.mode === "style") {
    const sel = kind === "quote" ? "blockquote.quote .q-para" : "div.thought p";
    const body =
      id === "italic"
        ? `  font-style: italic;
  color: ${color};`
        : id === "bold"
          ? `  font-weight: 600;
  color: ${color};`
          : /* highlight */ `  background: ${hexToRgba(color, 0.22)};
  border-radius: 2px;`;
    return `/* ${kind === "quote" ? "书摘" : "想法"}样式标识：${def.label} */
${sel} {
${body}
}`;
  }
  if (id === "none") return "";
  const cls = kind === "quote" ? "q-icon" : "t-icon";
  const char = markerChar(def, kind);
  const emojiNote = id === "emoji" ? `\n/* 彩色 emoji 标识（${char}）：部分阅读器（如微信读书）会丢弃彩色 emoji */` : "";
  // 书摘位置整体大一档（用户偏好：书摘标识更醒目），想法位置保持原尺寸
  const isQuote = kind === "quote";
  const body =
    id === "badge"
      ? isQuote
        ? `  display: inline-block;
  font-size: 0.88em;
  color: ${color};
  border: 1px solid ${hexToRgba(color, 0.55)};
  border-radius: 2px;
  padding: 0.04em 0.38em;
  margin-right: 0.45em;
  letter-spacing: 0.12em;`
        : `  display: inline-block;
  font-size: 0.72em;
  color: #FFFFFF;
  background: ${hexToRgba(color, 0.85)};
  border-radius: 2px;
  padding: 0.02em 0.3em;
  margin-right: 0.45em;
  letter-spacing: 0.12em;`
      : id === "emoji"
        ? `  font-size: ${isQuote ? "1.15em" : "0.95em"};
  margin-right: 0.35em;`
        : id === "glyph"
          ? `  font-size: ${isQuote ? "1.15em" : "0.95em"};
  color: ${color};
  font-weight: 600;
  margin-right: 0.3em;`
          : /* dot */ `  font-size: ${isQuote ? "0.78em" : "0.62em"};
  color: ${color};
  margin-right: 0.45em;
  vertical-align: ${isQuote ? "0.12em" : "0.15em"};`;
  return `span.${cls} {${emojiNote}
${body}
}`;
}

const JOURNAL_CSS = (embedFont: boolean, markers: MarkerSelection) => `
${embedFont ? `@font-face {
  font-family: "HandJournal";
  src: url("../fonts/hand.ttf") format("truetype");
  font-weight: 400;
  font-style: normal;
}` : ""}
body {
  font-family: ${embedFont ? `"HandJournal", ` : ""}Georgia, "Songti SC", serif;
  color: ${INK};
  margin: 0;
  line-height: 1.9;
}
/* 部分阅读引擎会用自带字体覆盖 body，正文容器再声明一次保证内嵌字体生效 */
section.book {
  font-family: ${embedFont ? `"HandJournal", ` : ""}Georgia, "Songti SC", serif;
  padding: 1.6em 1.1em;
}
h1 {
  font-size: 1.7em;
  font-weight: 600;
  letter-spacing: 0.02em;
  margin: 0.8em 0 0;
  line-height: 1.4;
}
h1 .douban {
  font-size: 0.62em;
  font-weight: 400;
  color: ${ACCENT};
  text-decoration: underline;
  margin-left: 0.5em;
  white-space: nowrap;
}
.rule { border-bottom: 1.5px dashed rgba(37, 42, 43, 0.32); margin: 0.9em 0 0.5em; }
p.info { font-size: 0.95em; color: #3D4446; margin: 0.35em 0; letter-spacing: 0.04em; }
p.info b { color: ${INK}; }
.stars { color: ${GOLD}; letter-spacing: 0.15em; }
div.cover { text-align: left; margin-bottom: 1em; }
div.cover img { max-width: 42%; box-shadow: 0 6px 18px rgba(37, 42, 43, 0.15); }
div.cover-placeholder {
  display: inline-block;
  width: 8em;
  height: 11.5em;
  line-height: 11.5em;
  text-align: center;
  background: #EEF0EF;
  color: ${SOFT};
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
  color: ${ACCENT};
  font-weight: 600;
}
p.intro { font-size: 0.9em; color: ${SOFT}; text-indent: 0; margin: 0.5em 0; text-align: justify; }
blockquote.quote {
  margin: 1em 0;
  padding: 0;
  border: none;
  font-size: 1em;
  color: ${INK};
}
blockquote.quote .q-para { margin: 0.45em 0; text-align: justify; }
blockquote.quote .pageno {
  display: block;
  text-align: right;
  font-size: 0.72em;
  color: ${SOFT};
  letter-spacing: 0.1em;
}
/* 书摘/想法标识（导出时按所选方案生成；符号类内联于首段避免 emoji 独占一行，样式类直接作用于段落） */
${markerCss("quote", markers.quote, effectiveMarkerColor(markers, "quote"))}
${markerCss("thought", markers.thought, effectiveMarkerColor(markers, "thought"))}
div.thought {
  background: rgba(62, 95, 85, 0.06);
  border-left: 3px solid rgba(62, 95, 85, 0.55);
  padding: 0.6em 0.9em;
  margin: 0.9em 0;
}
div.thought p { margin: 0; font-size: 0.9em; color: ${ACCENT}; text-align: justify; }
p.review { font-size: 1em; color: ${REVIEW_BLUE}; margin: 0.5em 0; text-align: justify; }
p.end {
  text-align: center;
  color: ${SOFT};
  letter-spacing: 0.4em;
  font-size: 0.8em;
  margin-top: 2.5em;
}
section.title-page h1 { font-size: 2.4em; margin-top: 3em; text-align: center; }
section.title-page .rule { margin: 1.2em 20%; }
section.title-page p { text-align: center; }
/* 生成封面：整页铺满 */
section.cover-page { padding: 0; margin: 0; text-align: center; }
section.cover-page img { max-width: 100%; max-height: 100%; }
`;

function navXhtml(titles: { id: string; title: string }[]): string {
  const items = titles
    .map((t) => `      <li><a href="text/${t.id}.xhtml">${escapeHtml(t.title)}</a></li>`)
    .join("\n");
  return `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="zh-CN" lang="zh-CN">
<head><title>目录</title></head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>目录</h1>
    <ol>
${items}
    </ol>
  </nav>
</body>
</html>`;
}

function ncxXhtml(uid: string, titles: { id: string; title: string }[]): string {
  const points = titles
    .map(
      (t, i) =>
        `  <navPoint id="nav-${t.id}" playOrder="${i + 1}">\n    <navLabel><text>${escapeHtml(t.title)}</text></navLabel>\n    <content src="text/${t.id}.xhtml"/>\n  </navPoint>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="utf-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="urn:uuid:${uid}"/>
    <meta name="dtb:depth" content="1"/>
  </head>
  <docTitle><text>阅读手账</text></docTitle>
  <navMap>
${points}
  </navMap>
</ncx>`;
}

function opfXhtml(
  uid: string,
  modified: string,
  items: { id: string; href: string; mediaType: string; properties?: string }[],
  spine: string[],
  hasCoverMeta = false,
): string {
  const manifest = items
    .map(
      (it) =>
        `    <item id="${it.id}" href="${it.href}" media-type="${it.mediaType}"${it.properties ? ` properties="${it.properties}"` : ""}/>`,
    )
    .join("\n");
  const spineXml = spine.map((id) => `    <itemref idref="${id}"/>`).join("\n");
  return `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="bookid">urn:uuid:${uid}</dc:identifier>
    <dc:title>阅读手账</dc:title>
    <dc:creator>阅读手账</dc:creator>
    <dc:language>zh-CN</dc:language>
    <meta property="dcterms:modified">${modified}</meta>${hasCoverMeta ? `\n    <meta name="cover" content="cover-image"/>` : ""}
  </metadata>
  <manifest>
${manifest}
  </manifest>
  <spine>
${spineXml}
  </spine>
</package>`;
}

export interface EpubBuildResult {
  /** JSZip 实例（浏览器 generateAsync({type:"blob"}) / Node {type:"nodebuffer"}） */
  zip: JSZip;
  /** 参与装订的书目（含封面嵌入情况） */
  chapters: { id: string; title: string; coverEmbedded: boolean }[];
}

/**
 * Canvas 绘制手账封面 → PNG（书架缩略图 + EPUB 首页）。
 * 手写字体直接烘进图片（FontFace 加载后绘制），不依赖阅读器字体支持；
 * Node/无 Canvas 环境返回 null（EPUB 退回无独立封面，仍有效）。
 */
async function renderCoverPng(
  books: JournalBook[],
  fontData: ArrayBuffer | null,
  dateText: string,
): Promise<ArrayBuffer | null> {
  if (typeof document === "undefined") return null;
  try {
    // 手写字体注册到 document.fonts 供 canvas 使用（失败则回退衬线）
    let handFamily: string | null = null;
    if (fontData) {
      try {
        const face = new FontFace("HandCover", fontData);
        await face.load();
        document.fonts.add(face);
        handFamily = "HandCover";
      } catch {
        /* 字体注册失败用衬线 */
      }
    }
    const font = (px: number, weight = 400) =>
      `${weight} ${px}px ${handFamily ? `"HandCover", ` : ""}Georgia, "Songti SC", serif`;

    const W = 1200;
    const H = 1800;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.textAlign = "center";

    // 纸色背景 + 双线框（实线外框 / 虚线内框，手账视觉）
    ctx.fillStyle = "#FBF9F3";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(62, 95, 85, 0.75)";
    ctx.lineWidth = 3;
    ctx.strokeRect(64, 64, W - 128, H - 128);
    ctx.strokeStyle = "rgba(62, 95, 85, 0.38)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([12, 10]);
    ctx.strokeRect(86, 86, W - 172, H - 172);
    ctx.setLineDash([]);

    // 顶部小标
    ctx.fillStyle = SOFT;
    ctx.font = font(34);
    ctx.fillText("R E A D I N G   J O U R N A L", W / 2, 330);
    ctx.fillStyle = ACCENT;
    ctx.font = font(30);
    ctx.fillText("· ◆ ·", W / 2, 420);

    // 主标题（手写体）
    ctx.fillStyle = INK;
    ctx.font = font(196, 600);
    try {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "14px";
    } catch {
      /* 旧引擎忽略 */
    }
    ctx.fillText("阅读手账", W / 2 + 7, 760);
    try {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
    } catch {
      /* ignore */
    }

    // 虚线分隔
    ctx.strokeStyle = "rgba(62, 95, 85, 0.5)";
    ctx.lineWidth = 2;
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    ctx.moveTo(W / 2 - 270, 880);
    ctx.lineTo(W / 2 + 270, 880);
    ctx.stroke();
    ctx.setLineDash([]);

    // 年份区间 + 收录数量
    const yearNums = books
      .map((b) => Number.parseInt((b.finishDate || b.startDate || "").slice(0, 4), 10))
      .filter((y) => Number.isFinite(y));
    const yearLabel =
      yearNums.length > 0
        ? yearNums[0] === yearNums[yearNums.length - 1]
          ? `${yearNums[0]} 年`
          : `${Math.min(...yearNums)} – ${Math.max(...yearNums)} 年`
        : "";
    ctx.fillStyle = ACCENT;
    ctx.font = font(62);
    ctx.fillText(yearLabel ? `${yearLabel} · 共 ${books.length} 本` : `共 ${books.length} 本`, W / 2, 1010);

    // 金色星级装饰
    ctx.fillStyle = GOLD;
    ctx.font = font(52);
    ctx.fillText("★   ★   ★   ★   ★", W / 2, 1440);

    // 底部导出日期
    ctx.fillStyle = SOFT;
    ctx.font = font(34);
    ctx.fillText(`导出于 ${dateText}`, W / 2, H - 220);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    return blob ? await blob.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** 封面页（整页显示生成的封面图） */
function coverPageXhtml(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="zh-CN" lang="zh-CN">
<head>
  <title>封面</title>
  <link rel="stylesheet" type="text/css" href="../css/journal.css" />
</head>
<body>
  <section class="book cover-page">
    <img src="../images/journal-cover.png" alt="阅读手账" />
  </section>
</body>
</html>`;
}

/**
 * 构建整本阅读手账的 EPUB（EPUB 3，含 nav + NCX 兼容目录）。
 * @param books 已合并排序的书目（mergeBooks 输出，从早到晚）
 * @param options.fontData 手写字体二进制（可 null：正文回退系统衬线；封面绘制亦尝试使用）
 * @param options.embedFont 是否把字体文件打包进 EPUB（封面为图片，字体已烘入，不受此项影响）
 * @param options.markers 书摘/想法前标识样式（默认文本徽标）
 */
export async function buildEpub(
  books: JournalBook[],
  options: {
    fontData?: ArrayBuffer | null;
    embedFont?: boolean;
    markers?: MarkerSelection;
  } = {},
): Promise<EpubBuildResult> {
  const markers: MarkerSelection = options.markers ?? { quote: "badge", thought: "badge" };
  const zip = new JSZip();
  const now = new Date();
  const modified = now.toISOString().replace(/\.\d+Z$/, "Z");
  const dateText = `${now.getFullYear()} 年 ${now.getMonth() + 1} 月 ${now.getDate()} 日`;
  const uid = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`;

  // mimetype 必须是第一个条目且不压缩
  zip.file("mimetype", "application/epub+zip", { compression: "STORE" });
  zip.file(
    "META-INF/container.xml",
    `<?xml version="1.0" encoding="utf-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`,
  );

  // 手写字体（11MB，按 embedFont 开关决定是否打包；封面绘制不受影响）
  const embedFont = options.embedFont !== false && !!options.fontData;
  if (embedFont && options.fontData) {
    zip.file("OEBPS/fonts/hand.ttf", options.fontData);
  }

  // 手账封面（Canvas 生成；浏览器环境生成 PNG，Node/失败时跳过）
  const journalCover = await renderCoverPng(books, options.fontData ?? null, dateText);
  if (journalCover) {
    zip.file("OEBPS/images/journal-cover.png", journalCover);
    zip.file("OEBPS/text/cover.xhtml", coverPageXhtml());
  }

  // 封面：逐一尝试下载（防盗链失败则降级书名占位）
  const coverItems: { id: string; href: string; mediaType: string }[] = [];
  const coverPaths: (string | null)[] = [];
  for (let i = 0; i < books.length; i++) {
    const url = books[i].coverUrl?.trim();
    let path: string | null = null;
    if (url) {
      const got = await fetchCover(url);
      if (got) {
        path = `images/cover-${i}.${got.ext}`;
        zip.file(`OEBPS/${path}`, got.data);
        coverItems.push({
          id: `cover-${i}`,
          href: path,
          mediaType: `image/${got.ext === "jpg" ? "jpeg" : got.ext}`,
        });
      }
    }
    coverPaths.push(path);
  }

  // 章节
  const chapters: EpubBuildResult["chapters"] = [];
  const spine: string[] = journalCover ? ["cover-page", "title-page"] : ["title-page"];
  const manifest: { id: string; href: string; mediaType: string; properties?: string }[] = [
    { id: "css", href: "css/journal.css", mediaType: "text/css" },
    { id: "title-page", href: "text/title-page.xhtml", mediaType: "application/xhtml+xml" },
    { id: "nav", href: "nav.xhtml", mediaType: "application/xhtml+xml", properties: "nav" },
    { id: "ncx", href: "toc.ncx", mediaType: "application/x-dtbncx+xml" },
    ...coverItems,
  ];
  if (journalCover) {
    manifest.unshift({
      id: "cover-image",
      href: "images/journal-cover.png",
      mediaType: "image/png",
      properties: "cover-image",
    });
    manifest.push({ id: "cover-page", href: "text/cover.xhtml", mediaType: "application/xhtml+xml" });
  }
  if (embedFont) manifest.push({ id: "hand-font", href: "fonts/hand.ttf", mediaType: "font/ttf" });

  zip.file("OEBPS/css/journal.css", JOURNAL_CSS(embedFont, markers));
  zip.file("OEBPS/text/title-page.xhtml", titlePageXhtml(books.length, dateText));

  for (let i = 0; i < books.length; i++) {
    const book = books[i];
    const id = `book-${i}`;
    zip.file(`OEBPS/text/${id}.xhtml`, chapterXhtml(book, coverPaths[i], markers));
    spine.push(id);
    manifest.push({ id, href: `text/${id}.xhtml`, mediaType: "application/xhtml+xml" });
    chapters.push({ id, title: book.title || `书 ${i + 1}`, coverEmbedded: !!coverPaths[i] });
  }

  zip.file("OEBPS/nav.xhtml", navXhtml(chapters.map((c) => ({ id: c.id, title: c.title }))));
  zip.file("OEBPS/toc.ncx", ncxXhtml(uid, chapters.map((c) => ({ id: c.id, title: c.title }))));
  zip.file("OEBPS/content.opf", opfXhtml(uid, modified, manifest, spine, !!journalCover));

  return { zip, chapters };
}

/**
 * 浏览器端一键导出：构建并触发下载 阅读手账.epub。
 * @param options.embedFont 是否内嵌手写字体（false 时 EPUB 正文回退系统衬线，体积小 ~11MB；
 *   封面为 Canvas 位图，手写字体直接烘入图片，不受此项影响）
 * @param options.markers 书摘/想法前标识样式
 */
export async function downloadEpub(
  books: JournalBook[],
  options: { embedFont?: boolean; markers?: MarkerSelection } = {},
): Promise<void> {
  const embedFont = options.embedFont !== false;
  // 字体始终获取：embedFont 时打包进 EPUB；否则仅用于绘制封面 PNG
  let fontData: ArrayBuffer | null = null;
  try {
    const res = await fetch("/fonts/AaManYuShouXieTi3.ttf", { referrerPolicy: "no-referrer" });
    if (res.ok) fontData = await res.arrayBuffer();
  } catch {
    /* 字体获取失败不阻断导出 */
  }
  const { zip } = await buildEpub(books, { fontData, embedFont, markers: options.markers });
  const blob = await zip.generateAsync({ type: "blob", mimeType: "application/epub+zip" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `阅读手账-${stamp}.epub`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
