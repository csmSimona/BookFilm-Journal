import JSZip from "jszip";
import type { JournalBook } from "./types";
import { cleanRichText } from "./text";

/**
 * 阅读手账 → EPUB 导出（纯前端）。
 * 结构：一卷书 = 一个章节，排版沿用阅读手账的手写笔记样式：
 * 封面 + 书名（豆瓣链接）+ 虚线信息块（作者/出版社/读完日期/金色星级）
 * + ABOUT/NOTES/REVIEW 分节标题 + 📌书摘 + 想法卡片（浅底墨绿竖线）+ 书评 + END。
 * 手写字体（AaManYuShouXieTi3）以 @font-face 嵌入 EPUB，离线阅读器也能还原样式。
 */

const ACCENT = "#3E5F55";
const INK = "#252A2B";
const SOFT = "#858B8C";
const GOLD = "#E8A93C";
const REVIEW_BLUE = "#2E5674";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** 10 分制 → 5 星文本（支持半星取整显示） */
function stars(rating: number | null | undefined): string {
  if (rating == null || !Number.isFinite(rating) || rating < 1 || rating > 10) return "";
  const value = Math.round(rating / 2);
  return "★".repeat(Math.max(1, Math.min(5, value))) + "☆".repeat(5 - Math.max(1, Math.min(5, value)));
}

function shortDate(d: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d.slice(5).replace("-", ".") : d;
}

/** 文本 → <p> 段落（\n 分段，保留空行） */
function paragraphs(text: string, cls: string): string {
  const paras = text.split("\n");
  return paras.map((p) => `<p class="${cls}">${escapeHtml(p) || "&nbsp;"}</p>`).join("\n      ");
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

function chapterXhtml(book: JournalBook, coverPath: string | null): string {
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
        parts.push(`<blockquote class="quote">📌 ${paragraphs(quote, "q-para")} ${pageNo}</blockquote>`);
      }
      if (thought.trim()) {
        parts.push(`<div class="thought"><p>※ ${escapeHtml(thought)}</p></div>`);
      }
    }
  }

  const review = cleanRichText(book.reviewContent).trim();
  if (review) {
    parts.push(sectionHeader("REVIEW · 书评"));
    parts.push(paragraphs(review, "review"));
    parts.push(`<p class="end">· END ·</p>`);
  }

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

const JOURNAL_CSS = (embedFont: boolean) => `
${embedFont ? `@font-face { font-family: "HandJournal"; src: url("../fonts/hand.ttf") format("truetype"); }` : ""}
body {
  font-family: ${embedFont ? `"HandJournal", ` : ""}Georgia, "Songti SC", serif;
  color: ${INK};
  margin: 0;
  line-height: 1.9;
}
section.book { padding: 2.2em 2em; }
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
blockquote.quote .pageno { font-size: 0.72em; color: ${SOFT}; letter-spacing: 0.1em; }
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
    <meta property="dcterms:modified">${modified}</meta>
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
 * 构建整本阅读手账的 EPUB（EPUB 3，含 nav + NCX 兼容目录）。
 * @param books 已合并排序的书目（mergeBooks 输出，从早到晚）
 * @param options.fontData 手写字体二进制（可 null：不嵌入，回退系统衬线）
 */
export async function buildEpub(
  books: JournalBook[],
  options: { fontData?: ArrayBuffer | null } = {},
): Promise<EpubBuildResult> {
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

  // 手写字体（11MB，可跳过）
  const embedFont = !!options.fontData;
  if (options.fontData) {
    zip.file("OEBPS/fonts/hand.ttf", options.fontData);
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
  const spine: string[] = ["title-page"];
  const manifest: { id: string; href: string; mediaType: string; properties?: string }[] = [
    { id: "css", href: "css/journal.css", mediaType: "text/css" },
    { id: "title-page", href: "text/title-page.xhtml", mediaType: "application/xhtml+xml" },
    { id: "nav", href: "nav.xhtml", mediaType: "application/xhtml+xml", properties: "nav" },
    { id: "ncx", href: "toc.ncx", mediaType: "application/x-dtbncx+xml" },
    ...coverItems,
  ];
  if (embedFont) manifest.push({ id: "hand-font", href: "fonts/hand.ttf", mediaType: "font/ttf" });

  zip.file("OEBPS/css/journal.css", JOURNAL_CSS(embedFont));
  zip.file("OEBPS/text/title-page.xhtml", titlePageXhtml(books.length, dateText));

  for (let i = 0; i < books.length; i++) {
    const book = books[i];
    const id = `book-${i}`;
    zip.file(`OEBPS/text/${id}.xhtml`, chapterXhtml(book, coverPaths[i]));
    spine.push(id);
    manifest.push({ id, href: `text/${id}.xhtml`, mediaType: "application/xhtml+xml" });
    chapters.push({ id, title: book.title || `书 ${i + 1}`, coverEmbedded: !!coverPaths[i] });
  }

  zip.file("OEBPS/nav.xhtml", navXhtml(chapters.map((c) => ({ id: c.id, title: c.title }))));
  zip.file("OEBPS/toc.ncx", ncxXhtml(uid, chapters.map((c) => ({ id: c.id, title: c.title }))));
  zip.file("OEBPS/content.opf", opfXhtml(uid, modified, manifest, spine));

  return { zip, chapters };
}

/** 浏览器端一键导出：构建并触发下载 阅读手账.epub */
export async function downloadEpub(books: JournalBook[]): Promise<void> {
  let fontData: ArrayBuffer | null = null;
  try {
    const res = await fetch("/fonts/AaManYuShouXieTi3.ttf", { referrerPolicy: "no-referrer" });
    if (res.ok) fontData = await res.arrayBuffer();
  } catch {
    /* 字体获取失败不阻断导出 */
  }
  const { zip } = await buildEpub(books, { fontData });
  const blob = await zip.generateAsync({ type: "blob", mimeType: "application/epub+zip" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `阅读手账-${stamp}.epub`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
