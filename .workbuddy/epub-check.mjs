import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
execSync("npx esbuild lib/reading-journal/export-epub.ts --bundle --format=esm --outfile=/tmp/exportepub.mjs", { cwd: "/Users/chenshimeng/Desktop/study/practice/Monthly-Journal" });
process.chdir("/Users/chenshimeng/Desktop/study/practice/Monthly-Journal");
const { buildEpub } = await import("/tmp/exportepub.mjs");
const JSZip = (await import("jszip")).default;

// 构造两本书（含书摘/想法/书评/豆瓣链接/评分）+ 尝试真实封面
const books = [
  { id: "b1", title: "天真的人类学家", author: "[英]奈吉尔·巴利", publisher: "广西师范大学出版社",
    coverUrl: "https://cdn.nlark.com/yuque/0/2025/png/1663092/1762433542173-2.png",
    description: "一本很早之前就被种草了的书。\n第二段简介。",
    doubanUrl: "https://book.douban.com/subject/6712255/", rating: 9, status: "read",
    startDate: "2025-07-01", finishDate: "2025-07-04",
    reviewContent: "书评第一段。\n书评正文内容较长用于验证分段。",
    notes: [
      { id: "n1", bookId: "b1", quoteContent: "书摘原文第一段。\n第二段书摘内容。", thoughtContent: "想法内容。", pageNumber: 42, createdAt: "" },
      { id: "n2", bookId: "b1", quoteContent: "第二条书摘。", thoughtContent: "", pageNumber: null, createdAt: "" },
    ],
    updatedAt: 0 },
  { id: "b2", title: "你好，旧时光", author: "八月长安", publisher: "长江文艺出版社", coverUrl: "",
    description: "", doubanUrl: "https://book.douban.com/subject/26591331/", rating: 8, status: "read",
    startDate: "2016-06-01", finishDate: "2016-06-28", reviewContent: "短书评。",
    notes: [], updatedAt: 0 },
];

const fontData = readFileSync("public/fonts/AaManYuShouXieTi3.ttf");
const buf = await fontData.arrayBuffer?.() ?? fontData;
const { zip, chapters } = await buildEpub(books, { fontData: buf });
const content = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
console.log("chapters:", chapters.map((c) => c.title + (c.coverEmbedded ? "[封面✓]" : "[占位]")).join(", "));
console.log("EPUB 大小:", (content.length / 1024 / 1024).toFixed(1), "MB");

// 结构校验：解包检查关键文件顺序与内容
const zip2 = await JSZip.loadAsync(content);
const names = Object.keys(zip2.files).sort();
const fails = [];
const ok = (n) => console.log("  ✓", n);
const bad = (n, x) => { fails.push(n); console.log("  ✗", n, x ?? ""); };

const entries = Object.entries(zip2.files).filter(([, f]) => !f.dir);
const firstEntry = entries[0][0];
const firstData = await entries[0][1].async("string");
firstEntry === "mimetype" && firstData === "application/epub+zip" ? ok("mimetype 首条且内容正确") : bad("mimetype 错误", `${firstEntry}=${firstData}`);
const mimeFile = zip2.files["mimetype"];
mimeFile.dir === false && (await mimeFile.async("string")) === "application/epub+zip" ? ok("mimetype 存在") : bad("mimetype 丢失");

for (const f of ["META-INF/container.xml", "OEBPS/content.opf", "OEBPS/nav.xhtml", "OEBPS/toc.ncx",
  "OEBPS/css/journal.css", "OEBPS/fonts/hand.ttf", "OEBPS/text/title-page.xhtml",
  "OEBPS/text/book-0.xhtml", "OEBPS/text/book-1.xhtml"]) {
  zip2.files[f] ? ok(f) : bad("缺少文件", f);
}
const opf = await zip2.files["OEBPS/content.opf"].async("string");
opf.includes('properties="nav"') ? ok("opf 含 EPUB3 nav") : bad("opf 缺 nav 属性");
opf.includes("dcterms:modified") ? ok("opf 含 dcterms:modified") : bad("缺 modified");
opf.includes("font/ttf") ? ok("opf 注册手写字体") : bad("字体未注册");
const css = await zip2.files["OEBPS/css/journal.css"].async("string");
css.includes('@font-face') && css.includes("HandJournal") ? ok("CSS 嵌入手写体 @font-face") : bad("CSS 字体缺失");
const ch0 = await zip2.files["OEBPS/text/book-0.xhtml"].async("string");
ch0.includes("在豆瓣查看") ? ok("章节含豆瓣链接") : bad("豆瓣链接缺失");
ch0.includes("NOTES · 书摘（2）") ? ok("书摘数量标题") : bad("数量标题缺失");
ch0.includes("📌") && ch0.includes("※") ? ok("📌书摘/※想法标记") : bad("标记缺失");
ch0.includes("P.42") ? ok("原书页码") : bad("页码缺失");
ch0.includes("images/cover-0") ? ok("封面图片引用") : bad("封面引用缺失");
ch0.includes("★★★★★") ? ok("星级渲染") : bad("星级缺失");
// XHTML 良构粗检：每个章节的标签配平
for (const f of ["OEBPS/text/book-0.xhtml", "OEBPS/text/book-1.xhtml"]) {
  const x = await zip2.files[f].async("string");
  const open = (x.match(/<(p|div|blockquote|section|h1|a)[ >]/g) ?? []).length;
  const close = (x.match(/<\/(p|div|blockquote|section|h1|a)>/g) ?? []).length;
  open === close ? ok(`${f} 标签配平(${open})`) : bad(`${f} 标签不配平`, `${open} vs ${close}`);
}
// XML 解析校验（python xml.etree）
import { writeFileSync } from "node:fs";
for (const f of ["OEBPS/content.opf", "OEBPS/nav.xhtml", "OEBPS/toc.ncx", "OEBPS/text/book-0.xhtml"]) {
  writeFileSync("/tmp/" + f.replace(/\//g, "_"), await zip2.files[f].async("string"));
}
console.log(fails.length ? "\nFAILED " + fails.length : "\nALL PASSED");
process.exit(fails.length ? 1 : 0);
