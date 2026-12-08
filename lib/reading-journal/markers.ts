/**
 * EPUB 导出「书摘/想法」标识样式注册表。
 * 导出 CSS（export-epub.ts）与网页端渲染（MarkerIcon / MarkerPanel / FlowBlocks）共用同一份定义，
 * 保证预览、笔记本页面与导出文件视觉一致。
 *
 * 两类方案：
 * - icon  类：在文本前插入一个标识符号（徽标 / Emoji / 几何符号）
 * - style 类：不加任何符号，直接修改文本样式（斜体 / 加粗 / 下划线 / 荧光底色）
 */

export type MarkerId =
  | "badge"
  | "emoji"
  | "glyph"
  | "dot"
  | "italic"
  | "bold"
  | "highlight"
  | "none";

export interface MarkerDef {
  id: MarkerId;
  /** UI 显示名称 */
  label: string;
  /** 兼容性说明（配置面板中提示） */
  compat: string;
  /** icon = 前置符号标识；style = 修改文本样式（无前置符号） */
  mode: "icon" | "style";
  /** 书摘位置的标识字符（style 类为空） */
  quote: string;
  /** 想法位置的标识字符（style 类为空） */
  thought: string;
}

/** 标识样式清单（顺序即配置面板中的展示顺序） */
export const MARKER_STYLES: MarkerDef[] = [
  {
    id: "badge",
    label: "文本徽标",
    mode: "icon",
    compat: "全平台可靠：所有阅读器 100% 正常显示（当前默认）",
    quote: "摘",
    thought: "想",
  },
  {
    id: "emoji",
    label: "彩色 Emoji",
    mode: "icon",
    compat:
      "Apple 图书、多看、Calibre 等可显示彩色图标；微信读书等部分阅读器会丢弃彩色 emoji，标识将消失（排版不受影响）",
    quote: "📌",
    thought: "💡",
  },
  {
    id: "glyph",
    label: "经典符号",
    mode: "icon",
    compat: "全平台可靠：单色文本符号，随正文字体渲染；符号可自选（书摘默认 ❝ / 想法默认 ✦）",
    quote: "❝",
    thought: "✦",
  },
  {
    id: "dot",
    label: "几何符号",
    mode: "icon",
    compat: "全平台可靠：单色几何符号，风格最克制",
    quote: "◆",
    thought: "●",
  },
  {
    id: "italic",
    label: "斜体",
    mode: "style",
    compat: "全平台可靠：不加符号，整段以斜体呈现",
    quote: "",
    thought: "",
  },
  {
    id: "bold",
    label: "加粗",
    mode: "style",
    compat: "全平台可靠：不加符号，整段加粗呈现",
    quote: "",
    thought: "",
  },
  {
    id: "highlight",
    label: "荧光底色",
    mode: "style",
    compat: "多数阅读器可显示金色荧光底色；个别阅读器可能忽略背景色（文本不受影响）",
    quote: "",
    thought: "",
  },
  {
    id: "none",
    label: "无标识",
    mode: "icon",
    compat: "不添加任何标识，正文直接开始",
    quote: "",
    thought: "",
  },
];

/** 经典符号候选库：书摘（引号类）/ 想法（标记类），首项为默认；面板中还可自定义输入 */
export const GLYPH_CHOICES: { quote: string[]; thought: string[] } = {
  quote: ["❝", "「", "『", "★", "☆", "✿", "❀", "➠", "➡︎", "➾", "➜"],
  thought: ["✦", "❋", "✳", "⁂", "✎", "※", "❧", "✻", "★", "☆", "✿", "❀", "➠", "➡︎", "➾", "➜"],
};
/** 按 id 取样式定义，找不到回退 badge（默认） */
export function markerDef(id: MarkerId | undefined): MarkerDef {
  return MARKER_STYLES.find((m) => m.id === id) ?? MARKER_STYLES[0];
}

/** 标识默认色（手账墨绿） */
export const DEFAULT_MARKER_COLOR = "#3E5F55";

/** 标识颜色候选（与手账纸面/墨绿主题协调；首项为默认） */
export const MARKER_COLORS: { name: string; value: string }[] = [
  { name: "墨绿", value: "#3E5F55" },
  { name: "绛红", value: "#9E3B33" },
  { name: "金棕", value: "#B8863B" },
  { name: "藏蓝", value: "#33506B" },
  { name: "紫檀", value: "#6E4A6B" },
  { name: "炭黑", value: "#33383A" },
];

/** 标识是否支持自定义颜色（emoji 为彩色字形颜色无效，none 无元素） */
export function markerSupportsColor(id: MarkerId): boolean {
  return id !== "emoji" && id !== "none";
}

export interface MarkerSelection {
  /** 书摘标识 */
  quote: MarkerId;
  /** 想法标识 */
  thought: MarkerId;
  /** 经典符号方案下书摘位置的自选符号（缺省用 GLYPH_CHOICES 首项） */
  glyphQuote?: string;
  /** 经典符号方案下想法位置的自选符号 */
  glyphThought?: string;
  /** 书摘标识颜色（缺省墨绿） */
  quoteColor?: string;
  /** 想法标识颜色（缺省墨绿） */
  thoughtColor?: string;
}

export const DEFAULT_MARKERS: MarkerSelection = { quote: "badge", thought: "badge" };

/** 校验并归一化（localStorage 读回的原始值；已下线的样式自动回退默认） */
export function normalizeMarkers(raw: unknown): MarkerSelection {
  const ids = new Set(MARKER_STYLES.map((m) => m.id));
  const obj = (raw ?? {}) as Record<string, unknown>;
  const glyphChar = (v: unknown): string | undefined => {
    const s = typeof v === "string" ? v.trim() : "";
    return s && s.length <= 2 ? s : undefined;
  };
  const hexColor = (v: unknown): string | undefined => {
    const s = typeof v === "string" ? v.trim() : "";
    return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(s) ? s : undefined;
  };
  return {
    quote: ids.has(obj.quote as MarkerId) ? (obj.quote as MarkerId) : DEFAULT_MARKERS.quote,
    thought: ids.has(obj.thought as MarkerId) ? (obj.thought as MarkerId) : DEFAULT_MARKERS.thought,
    glyphQuote: glyphChar(obj.glyphQuote),
    glyphThought: glyphChar(obj.glyphThought),
    quoteColor: hexColor(obj.quoteColor),
    thoughtColor: hexColor(obj.thoughtColor),
  };
}

/** 经典符号方案的实际生效字符（自定义优先，回退候选库默认） */
export function effectiveGlyphChar(sel: MarkerSelection, kind: "quote" | "thought"): string {
  const custom = kind === "quote" ? sel.glyphQuote : sel.glyphThought;
  if (custom && custom.trim()) return custom.trim();
  return markerChar(markerDef("glyph"), kind);
}

/** 标识的实际生效颜色（自定义优先，回退墨绿默认） */
export function effectiveMarkerColor(sel: MarkerSelection, kind: "quote" | "thought"): string {
  const custom = kind === "quote" ? sel.quoteColor : sel.thoughtColor;
  return custom && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(custom)
    ? custom
    : DEFAULT_MARKER_COLOR;
}

/** hex（#RGB / #RRGGBB）→ rgba 字符串；非法输入原样返回 */
export function hexToRgba(hex: string, alpha: number): string {
  const m = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return hex;
  let h = m[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** 位置 → 标识字符（style 类恒为空字符串） */
export function markerChar(def: MarkerDef, kind: "quote" | "thought"): string {
  return kind === "quote" ? def.quote : def.thought;
}
