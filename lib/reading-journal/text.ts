/**
 * 富文本清理：书摘/简介等导入文本可能携带 <br> 等标签与零宽字符。
 * 导入时清理一次（parse-json），渲染前再清理一次（兜底旧存量数据）。
 */

/** <br> → 换行，剥离其余 HTML 标签，解常见实体，去零宽字符 */
export function cleanRichText(v: unknown): string {
  return String(v ?? "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&");
}
