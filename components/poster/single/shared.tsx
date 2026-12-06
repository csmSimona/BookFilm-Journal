"use client";

import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { Palette, SingleWorkMeta, Work } from "@/lib/types";
import { isLightHex, mixHex } from "@/lib/color";
import { Frame } from "../shared";

/** 单本作品海报共享组件：评分、评论、票根齿孔、图片区域等，供 10 套模板复用。 */

/**
 * 票根模板的画布衬底色：与票根纸面（surface）拉开一档对比，
 * 让票根像贴在深色衬纸上的实体票——浅色主题往主文字色方向压深，
 * 深色主题进一步加深。齿孔颜色必须与本函数返回值一致才能形成「打穿」效果。
 */
export function ticketStageColor(p: Palette): string {
  return isLightHex(p.background)
    ? mixHex(p.background, p.textPrimary, 0.18)
    : mixHex(p.background, "#000000", 0.32);
}

export const POSTER_W = 1242;
/** 单本作品海报画布为 3:4，与月度/年度海报一致。 */
export const POSTER_H = 1660;
/** 横向票根背景画布的基准高度；默认宽 1242、高 932，超宽内容会撑大画布。 */
export const POSTER_LANDSCAPE_H = Math.round((POSTER_W * 3) / 4);

/**
 * 氛围票根：衬纸画布的封面模糊背景层。
 * 封面放大裁切 + 高斯模糊铺满画布，再叠一层衬底色蒙层压暗，
 * 让票面信息在模糊背景上保持可读；无封面时退化为纯衬底色。
 */
export function BlurredCoverBackdrop({
  work,
  stage,
}: {
  work: Work;
  /** 衬底色（ticketStageColor），同时作为蒙层颜色保持配色统一。 */
  stage: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(work.cover) && failedSrc !== work.cover;

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {showImage ? (
        // 外扩 5% 保证模糊边缘不露出透明空隙
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={work.cover}
          alt=""
          aria-hidden
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(work.cover)}
          style={{
            position: "absolute",
            width: "110%",
            height: "110%",
            objectFit: "cover",
            filter: "blur(32px)",
            opacity: 0.9,
          }}
        />
      ) : null}
      <div style={{ position: "absolute", inset: 0, background: stage, opacity: 0.55 }} />
    </div>
  );
}

/** 单本作品海报统一画布（默认 3:4，横向票根以 4:3 为基准并允许动态加宽）。 */
export function SingleFrame({
  p,
  children,
  style,
  height,
  noise = true,
}: {
  p: Palette;
  children: ReactNode;
  style?: CSSProperties;
  /** 画布高度：票根模板内容过长时自动加高；横向排版以 932 为基准高度。 */
  height?: number;
  /** 噪点纹理；票根模板传 false 保持纯色，保证打孔效果干净。 */
  noise?: boolean;
}) {
  return (
    <Frame p={p} width={POSTER_W} height={height ?? POSTER_H} noise={noise} style={style}>
      {children}
    </Frame>
  );
}

const SERIF = "var(--font-playfair), 'Noto Serif SC', Georgia, serif";
const CN_SERIF = "'Noto Serif SC', var(--font-playfair), Georgia, serif";
const SANS = "var(--font-inter), 'Noto Sans SC', system-ui, sans-serif";
const CN_SANS = "'Noto Sans SC', var(--font-inter), system-ui, sans-serif";

export { SERIF, CN_SERIF, SANS, CN_SANS };

/** 小号全大写标签文字。 */
export function microLabel(p: Palette, extra?: CSSProperties): CSSProperties {
  return {
    fontFamily: SANS,
    fontSize: 10,
    fontWeight: 500,
    letterSpacing: "0.24em",
    textTransform: "uppercase",
    color: p.textSecondary,
    lineHeight: 1.4,
    ...extra,
  };
}

export function DashedRule({ p, style, vertical = false }: { p: Palette; style?: CSSProperties; vertical?: boolean }) {
  // 分割线加深加粗：向主文字色方向压深一档，保证在票面上清晰可辨
  const lineColor = mixHex(p.divider, p.textPrimary, 0.45);
  if (vertical) {
    // 竖向撕票线（横向票根：左封面 / 右信息的分隔）
    return <div style={{ borderLeft: `2px dashed ${lineColor}`, width: 0, alignSelf: "stretch", ...style }} />;
  }
  return <div style={{ borderTop: `2px dashed ${lineColor}`, width: "100%", ...style }} />;
}

/** 仅票根模式：票身宽度（与两个票根模板一致）。 */
export const TICKET_W = 780;
/** 横向排版票身宽度（左封面 + 右信息，需要更宽的票面）。 */
export const TICKET_H_W = 1060;
/** 横向排版左半封面宽度；右半信息区可用宽度 = 1060 - 420 - 分隔线 2 - 左右内边距 92。 */
export const TICKET_H_COVER_W = 420;
/** 横向票根左右两侧的垂直齿孔数量。 */
export const TICKET_H_SIDE_PUNCHES = 9;
/** 按排版返回票身宽度。 */
export function ticketBodyWidth(meta: {
  ticketVariant?: "classic" | "split" | "horizontal";
}): number {
  return meta.ticketVariant === "horizontal" ? TICKET_H_W : TICKET_W;
}

/**
 * 是否启用氛围衬纸（封面模糊背景）。
 * 兼容旧数据：legacy ticketVariant "blur"（曾与排版互斥）视为 classic + 模糊开启。
 */
export function isBlurStage(meta: { blurStage?: boolean; ticketVariant?: string }): boolean {
  return meta.blurStage === true || meta.ticketVariant === "blur";
}

/** 票根排版（归一化）：legacy "blur" 回退为 classic。 */
export function ticketLayout(meta: { ticketVariant?: string }): "classic" | "split" | "horizontal" {
  if (meta.ticketVariant === "blur") return "classic";
  return meta.ticketVariant === "split" || meta.ticketVariant === "horizontal"
    ? meta.ticketVariant
    : "classic";
}

/**
 * 仅票根模式的透明打孔 mask：多层 radial-gradient 相乘（mask-composite: intersect），
 * 每层在孔位处透明、其余不透明。
 * 经典/上下分栏：上下边缘齿孔 + 撕票线左右半圆；tearY 为撕票线孔圆心。
 * 横向排版传 tearX：左右边缘垂直齿孔 + 竖向撕票线在票身上下边缘各一个半圆孔。
 */
export function buildTicketMaskImage(
  width: number,
  height: number,
  tearY: number,
  punchCount = 15,
  punchR = 13,
  tearR = 20,
  tearX?: number,
): string {
  const parts: string[] = [];
  if (tearX !== undefined) {
    const step = height / punchCount;
    for (let i = 0; i < punchCount; i++) {
      const y = (i + 0.5) * step;
      parts.push(`radial-gradient(circle ${punchR}px at 0px ${y}px, transparent 97%, #000 100%)`);
      parts.push(`radial-gradient(circle ${punchR}px at ${width}px ${y}px, transparent 97%, #000 100%)`);
    }
    parts.push(`radial-gradient(circle ${tearR}px at ${tearX}px 0px, transparent 97%, #000 100%)`);
    parts.push(`radial-gradient(circle ${tearR}px at ${tearX}px ${height}px, transparent 97%, #000 100%)`);
  } else {
    const step = width / punchCount;
    for (let i = 0; i < punchCount; i++) {
      const x = (i + 0.5) * step;
      parts.push(`radial-gradient(circle ${punchR}px at ${x}px 0px, transparent 97%, #000 100%)`);
      parts.push(`radial-gradient(circle ${punchR}px at ${x}px ${height}px, transparent 97%, #000 100%)`);
    }
    parts.push(`radial-gradient(circle ${tearR}px at 0px ${tearY}px, transparent 97%, #000 100%)`);
    parts.push(`radial-gradient(circle ${tearR}px at ${width}px ${tearY}px, transparent 97%, #000 100%)`);
  }
  return parts.join(", ");
}

/** 透明打孔的 mask 样式（Webkit 前缀 + 标准语法，合成模式取交集让所有孔同时生效）。 */
export function ticketMaskStyle(maskImage: string | undefined): CSSProperties {
  if (!maskImage) return {};
  return {
    WebkitMaskImage: maskImage,
    maskImage,
    WebkitMaskComposite: "source-in",
    maskComposite: "intersect",
  };
}

export function HairRule({ p, style }: { p: Palette; style?: CSSProperties }) {
  return <div style={{ height: 1, background: p.divider, width: "100%", ...style }} />;
}

/* ————— 星级评分（支持半星） ————— */

const STAR_PATH =
  "M12 1.8l3 6.3 6.9.9-5.1 4.8 1.3 6.8-6.1-3.4-6.1 3.4 1.3-6.8L2.1 9l6.9-.9z";

function Star({
  kind,
  color,
  emptyColor,
  size,
}: {
  kind: "full" | "half" | "empty";
  color: string;
  emptyColor: string;
  size: number;
}) {
  return (
    <span style={{ position: "relative", width: size, height: size, display: "inline-block" }}>
      <svg width={size} height={size} viewBox="0 0 24 24" style={{ position: "absolute", inset: 0 }}>
        <path
          d={STAR_PATH}
          fill={kind === "full" ? color : "transparent"}
          stroke={kind === "empty" ? emptyColor : color}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
      </svg>
      {kind === "half" ? (
        <span style={{ position: "absolute", inset: 0, width: "50%", overflow: "hidden" }}>
          <svg width={size} height={size} viewBox="0 0 24 24">
            <path d={STAR_PATH} fill={color} stroke={color} strokeWidth={1.4} strokeLinejoin="round" />
          </svg>
        </span>
      ) : null}
    </span>
  );
}

export function StarRating({
  value,
  p,
  size = 20,
  gap = 4,
  count = 5,
}: {
  value?: number;
  p: Palette;
  size?: number;
  gap?: number;
  /** 星标数量：默认 5 星（评分 0–5），票根可用 10 星（评分按比例折算）。 */
  count?: number;
}) {
  const scaled = value === undefined ? undefined : (value / 5) * count;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap }}>
      {Array.from({ length: count }).map((_, i) => {
        const filled = scaled !== undefined && scaled >= i + 1;
        const half = scaled !== undefined && !filled && scaled > i;
        return (
          <Star
            key={i}
            kind={filled ? "full" : half ? "half" : "empty"}
            color={p.accent}
            emptyColor={p.divider}
            size={size}
          />
        );
      })}
    </span>
  );
}

/** 星级 + 数字评分组合，评分是海报的重要视觉元素。 */
export function RatingBlock({
  value,
  p,
  starSize = 20,
  numericSize = 40,
  align = "left",
  numeric = true,
}: {
  value?: number;
  p: Palette;
  starSize?: number;
  numericSize?: number;
  align?: "left" | "center" | "right";
  numeric?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start",
        gap: 6,
      }}
    >
      <StarRating value={value} p={p} size={starSize} />
      {numeric ? (
        <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
          <span
            style={{
              fontFamily: SERIF,
              fontSize: numericSize,
              fontWeight: 600,
              lineHeight: 0.9,
              color: p.textPrimary,
              letterSpacing: "-0.02em",
            }}
          >
            {value === undefined ? "—" : Number.isInteger(value) ? value.toFixed(1) : String(value)}
          </span>
          <span style={microLabel(p, { fontSize: 9 })}>/ 5.0</span>
        </div>
      ) : null}
    </div>
  );
}

/* ————— 作品图片（保持原始比例，不拉伸） ————— */

export function SingleImage({
  work,
  p,
  ratio,
  fit = "cover",
  style,
  label = "NO COVER",
}: {
  work: Work;
  p: Palette;
  /** 宽高比（width / height），如书籍封面 0.72、电影海报 0.68；不传时按图片原始比例自适应高度。 */
  ratio?: number;
  fit?: "cover" | "contain";
  style?: CSSProperties;
  label?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(work.cover) && failedSrc !== work.cover;

  return (
    <div
      style={{
        position: "relative",
        overflow: "hidden",
        ...(ratio ? { aspectRatio: `${ratio}` } : {}),
        background: p.coverBackground,
        border: `1px solid ${p.divider}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        ...style,
      }}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={work.cover}
          alt={work.title}
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(work.cover)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: fit,
            display: "block",
          }}
        />
      ) : (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
            color: p.accent,
          }}
        >
          <div style={{ width: 32, height: 1, background: p.accent, opacity: 0.6 }} />
          <div style={{ fontFamily: CN_SERIF, fontSize: 48, lineHeight: 1 }}>
            {(work.title || "书").trim().slice(0, 1)}
          </div>
          <div style={microLabel(p, { fontSize: 9 })}>{label}</div>
        </div>
      )}
    </div>
  );
}

/* ————— 信息行 ————— */

export function MetaRow({
  label,
  value,
  p,
  labelWidth = 64,
  valueSize = 13,
}: {
  label: string;
  value?: string | number;
  p: Palette;
  labelWidth?: number;
  valueSize?: number;
}) {
  if (value === undefined || value === null || String(value).trim() === "") return null;
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
      <span style={microLabel(p, { fontSize: 8.5, width: labelWidth, flex: "none" })}>{label}</span>
      <span
        style={{
          fontFamily: CN_SANS,
          fontSize: valueSize,
          color: p.textPrimary,
          lineHeight: 1.5,
          letterSpacing: "0.02em",
        }}
      >
        {String(value)}
      </span>
    </div>
  );
}

/* ————— 评论（模式 / 字号 / 对齐 / 防溢出） ————— */

export type ResolvedReview = {
  /** 金句摘录（展示时加「」），可能为空 */
  quote: string | null;
  /** 完整评价（未填写时回显月度短评），可能为空 */
  review: string | null;
};

/** 同时解析金句摘录与完整评价（两者可共存展示）；都没有时返回 null。 */
export function resolveReview(meta: SingleWorkMeta, work: Work): ResolvedReview | null {
  const quote = (meta.quote ?? "").trim() || null;
  const review = (meta.review ?? work.note ?? "").trim() || null;
  if (!quote && !review) return null;
  return { quote, review };
}

export function ReviewText({
  meta,
  work,
  p,
  baseSize = 15,
  maxLines,
  align = "left",
  serif = true,
  showLabel = false,
  style,
}: {
  meta: SingleWorkMeta;
  work: Work;
  p: Palette;
  baseSize?: number;
  /** 最大行数，超出自动截取（防止溢出） */
  maxLines?: number;
  align?: "left" | "center";
  serif?: boolean;
  showLabel?: boolean;
  style?: CSSProperties;
}) {
  const review = resolveReview(meta, work);
  if (!review) return null;
  const size = Math.round(baseSize * (meta.reviewSize ?? 1));

  const textStyle: CSSProperties = {
    fontFamily: serif ? CN_SERIF : CN_SANS,
    fontSize: size,
    lineHeight: 1.85,
    color: p.textPrimary,
    textAlign: meta.reviewAlign ?? align,
    letterSpacing: "0.02em",
    // 保留输入时的换行符与连续空格，支持多段书评/影评
    whiteSpace: "pre-wrap",
    ...(maxLines
      ? {
          display: "-webkit-box",
          WebkitLineClamp: maxLines,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }
      : {}),
  };

  return (
    <div style={style}>
      {review.quote ? (
        <div style={textStyle}>「 {review.quote} 」</div>
      ) : null}
      {review.review ? (
        <>
          {review.quote ? (
            <div
              style={{
                marginTop: Math.round(size * 0.8),
                borderTop: `1px solid ${p.divider}`,
                width: "32%",
                opacity: 0.85,
                marginBottom: Math.round(size * 0.8),
              }}
            />
          ) : null}
          <div style={textStyle}>{review.review}</div>
        </>
      ) : null}
    </div>
  );
}

/* ————— 票根 / 邮票效果 ————— */

/** 票根模板画布的基准宽度、内边距与书评基准字号（与各票根模板保持一致）。 */
const TICKET_LAYOUT = {
  book_ticket: { width: 780, padX: 52, reviewSize: 30 },
  film_ticket: { width: 780, padX: 52, reviewSize: 30 },
} as const;

/**
 * 估算书评/影评完整展示（不截断）需要的高度增量。
 * 基准按 3 行以内排版，超出部分每行按字号 × 1.85 行高扩展画布高度。
 */
function estimateReviewExtraHeight(
  meta: SingleWorkMeta,
  work: Work,
  innerWidth: number,
  baseSize: number,
  baseLines: number,
): number {
  const review = resolveReview(meta, work);
  if (!review) return 0;
  const size = Math.round(baseSize * (meta.reviewSize ?? 1));
  // 0.92 系数兜底标点换行、段落空格等造成的实际每行字符数下降
  const charsPerLine = Math.max(8, Math.floor((innerWidth / size) * 0.92));
  const countLines = (text: string) =>
    Math.max(
      1,
      text
        .split("\n")
        .reduce((sum, para) => sum + Math.max(1, Math.ceil(para.length / charsPerLine)), 0),
    );
  // 金句与完整评价各占一块，分别计行；两者都有时中间加分隔空隙
  const texts = [review.quote ? `${review.quote}」` : null, review.review].filter(
    (t): t is string => Boolean(t),
  );
  const totalLines = texts.reduce((sum, t) => sum + countLines(t), 0);
  const bothGap = texts.length > 1 ? Math.round(size * 1.6 + 12) : 0;
  const extraLines = Math.max(0, totalLines - baseLines);
  // 段落之间还有额外行距，多段时再加一点余量
  const paragraphExtra =
    texts.reduce((sum, t) => sum + Math.max(0, t.split("\n").length - 1), 0) * 6;
  return Math.round(extraLines * size * 1.85 + paragraphExtra + bothGap) + (extraLines > 0 ? 28 : 0);
}

/**
 * 单本海报画布高度：票根模板按内容估算（海报图 + 标题 + 副行 + 档案网格 + 评分
 * + 评论 + 序号），内容超出基准高度时自动加高画布，保证不溢出。
 * 经典/上下分栏宽度固定 1242；横向排版由实际票身与左右留白决定宽度。
 */
export function singlePosterHeight(
  template: string,
  work: Work,
  meta: SingleWorkMeta,
  serial?: PosterSerial | null,
): number {
  const layout = TICKET_LAYOUT[template as keyof typeof TICKET_LAYOUT];
  if (!layout) return POSTER_H;
  const isFilm = template === "film_ticket";
  const horizontal = meta.ticketVariant === "horizontal";
  // 横向排版：右半信息区宽度（票身 1060 - 左封面 420 - 分隔线 2 - 内边距 92）
  const innerW = horizontal ? 546 : layout.width - layout.padX * 2; // 竖向票根为 640
  // 画布上下留白 76×2 + 票根上下内边距 48+44
  const chrome = 152 + 92;

  // 海报图：经典排版宽度固定 676；上下分栏排版铺满票身宽度（780），
  // 高度按封面原始比例动态变化（估算取常见比例：书籍 0.72 / 电影海报 0.68）
  const split = meta.ticketVariant === "split";
  const imgH = (horizontal ? TICKET_H_COVER_W : split ? layout.width : 676) / (isFilm ? 0.68 : 0.72);

  // 标题：粗体 58 / 行高 1.25，最多 2 行（年份括号按约 6 字符折算）
  const titleLen = (work.title || "未命名").length + (work.year ? 6 : 0);
  const titleChars = Math.max(4, Math.floor((innerW / 58) * 0.92));
  const titleH = Math.min(2, Math.ceil(titleLen / titleChars)) * 58 * 1.25;

  // 撕票线：经典排版 marginTop 28 + 分割线；上下分栏排版紧贴封面下缘
  const tearH = split ? 1 : 29;

  // 撕票线下副行：书籍 著者 / 译者·出版社（各一行 30×1.8）；电影 英文原名（最多 2 行）
  let subH = 0;
  if (isFilm) {
    if (meta.titleEn) {
      const chars = Math.max(8, Math.floor((innerW / 30) * 1.6)); // 英文字符约占半宽
      subH = 24 + Math.min(2, Math.ceil(meta.titleEn.length / chars)) * 54;
    }
  } else {
    if (work.creator) subH += 54;
    if (meta.translator || meta.publisher) subH += 54;
    if (subH > 0) subH += 24;
  }

  // 档案网格：两列，粗体标签 28 + 间距 8 + 值 28×1.5（值最多按 2 行估算）
  const rawFacts: (string | number | undefined)[] =
    isFilm === true
      ? [work.creator, meta.cast, work.year, meta.country, meta.genre, meta.runtime, meta.watchDate]
      : [
          meta.isbn,
          meta.wordCount,
          // 阅读时间：两侧都有显示区间，只有一侧只显示那一个
          meta.readStart && meta.readEnd
            ? `${meta.readStart} ~ ${meta.readEnd}`
            : (meta.readStart || meta.readEnd),
          meta.readDays,
        ];
  const factValues = rawFacts
    .filter((v) => v !== undefined && String(v).trim() !== "")
    .map((v) => String(v));
  let factsH = 0;
  if (factValues.length > 0) {
    const colW = (innerW - 32) / 2;
    const chars = Math.max(4, Math.floor((colW / 28) * 0.92));
    const valueLines = (v: string) => Math.min(2, Math.max(1, Math.ceil(v.length / chars)));
    const rows: number[] = [];
    for (let i = 0; i < factValues.length; i += 2) {
      const a = valueLines(factValues[i]);
      const b = factValues[i + 1] !== undefined ? valueLines(factValues[i + 1]) : 0;
      rows.push(36 + Math.max(a, b) * 42); // 标签 28 + 间距 8 + 值行
    }
    factsH = 30 + rows.reduce((s, h) => s + h, 0) + (rows.length - 1) * 26;
  }

  // 评分行：五星 40 高（未评分显示「—」，行依然渲染）
  const ratingH = 72;

  // 评论基准 3 行 + 超出部分的加高量
  const reviewH = 26 + 3 * layout.reviewSize * 1.85;
  const reviewExtra = estimateReviewExtraHeight(
    meta,
    work,
    innerW,
    layout.reviewSize,
    3,
  );

  // 序号块：分割线 + 序号行（年度/累计都手动清空时整块不渲染，否则有 serial 就渲染）
  const mSerial = manualSerial(meta);
  const serialH = serial && (!mSerial.yearCleared || !mSerial.totalCleared) ? 90 : 0;

  // 横向排版：票身高度由右半信息区决定（信息区定宽 638），封面高度与票身一致、宽度按封面比例
  if (horizontal) {
    const infoH = 80 + titleH + subH + factsH + ratingH + reviewH + reviewExtra + serialH;
    const neededH = 152 + infoH;
    return Math.max(POSTER_LANDSCAPE_H, Math.round(neededH * 1.06));
  }

  const needed =
    chrome + imgH + 36 + titleH + tearH + subH + factsH + ratingH + reviewH + reviewExtra + serialH;
  // 估算系数留 4% 余量；不足基准 1660 时保持 3:4 不变
  return Math.max(POSTER_H, Math.round(needed * 1.04));
}

/** 邮票齿孔：一排打孔圆点（颜色与画布衬底一致，形成「打穿」效果）。 */
export function PunchRow({
  p,
  count,
  hole = 12,
  gap = 8,
  holeColor,
  style,
}: {
  p: Palette;
  count: number;
  hole?: number;
  gap?: number;
  /** 孔洞颜色：票根模板画布为衬底色时传入 ticketStageColor(p)，默认海报背景色。 */
  holeColor?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        position: "absolute",
        // 与 PunchColumn 一致：压在分栏封面上方，否则封面（position:relative、DOM 靠后）会盖住打孔圆
        zIndex: 1,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "space-around",
        alignItems: "center",
        ...style,
      }}
    >
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          style={{
            width: hole,
            height: hole,
            borderRadius: 999,
            background: holeColor ?? p.background,
            flex: "none",
          }}
        />
      ))}
    </div>
  );
}

/** 垂直齿孔列（票根撕口）。 */
export function PunchColumn({
  p,
  count,
  hole = 10,
  holeColor,
  style,
}: {
  p: Palette;
  count: number;
  hole?: number;
  holeColor?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        position: "absolute",
        zIndex: 1,
        top: 0,
        bottom: 0,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-around",
        alignItems: "center",
        ...style,
      }}
    >
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          style={{
            width: hole,
            height: hole,
            borderRadius: 999,
            background: holeColor ?? p.background,
            flex: "none",
          }}
        />
      ))}
    </div>
  );
}

/** 撕口两端的半圆缺口。 */
export function TearNotch({
  p,
  size = 22,
  holeColor,
  style,
}: {
  p: Palette;
  size?: number;
  holeColor?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      style={{
        position: "absolute",
        width: size,
        height: size,
        borderRadius: 999,
        background: holeColor ?? p.background,
        ...style,
      }}
    />
  );
}

/* ————— 其他 ————— */

export function MetaChip({
  label,
  value,
  p,
}: {
  label: string;
  value?: string | number;
  p: Palette;
}) {
  if (value === undefined || String(value).trim() === "") return null;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "baseline",
        gap: 6,
        border: `1px solid ${p.divider}`,
        background: p.surface,
        padding: "5px 10px",
      }}
    >
      <span style={microLabel(p, { fontSize: 7.5 })}>{label}</span>
      <span style={{ fontFamily: CN_SANS, fontSize: 11, color: p.textPrimary }}>{String(value)}</span>
    </span>
  );
}

/** 单本海报序号信息：作品在同类记录中的位置（当年 + 全部年份累计；无数据时不展示）。 */
export type PosterSerial = {
  year: number;
  /** 当年第 N 本 / 共 M 本。 */
  index: number;
  total: number;
  /** 全部年份累计第 N 本 / 共 M 本。 */
  allIndex: number;
  allTotal: number;
};

/**
 * 手工填写的清单序号状态（meta.serialYear / serialTotal）：
 * - 非空 → 手工值（year/total），海报展示 formatSerial 后的值；
 * - undefined（未编辑过）→ 海报回退展示自动计数；
 * - 编辑过但为空字符串（yearCleared/totalCleared）→ 对应项不展示，也不回退自动计数。
 */
export function manualSerial(meta: SingleWorkMeta): {
  year?: string;
  total?: string;
  yearCleared: boolean;
  totalCleared: boolean;
} {
  const year = meta.serialYear?.trim();
  const total = meta.serialTotal?.trim();
  return {
    year: year || undefined,
    total: total || undefined,
    yearCleared: meta.serialYear !== undefined && !year,
    totalCleared: meta.serialTotal !== undefined && !total,
  };
}

/** 序号展示格式：纯数字补齐两位（如 1 → 01），非数字原样展示。 */
export function formatSerial(value: string): string {
  return /^\d+$/.test(value) ? value.padStart(2, "0") : value;
}

/** 单本作品海报统一 Props：作品引用 + 扩展信息 + 主题调色板。 */
export interface SinglePosterProps {
  work: Work;
  meta: SingleWorkMeta;
  palette: Palette;
  /** 当年同类记录序号（第 N 本 / 共 M 本）；未提供或无数据时不渲染。 */
  serial?: PosterSerial | null;
}

/** 展签式名称行：书名 / 作者大字排版。 */
export function TitleBlock({
  work,
  p,
  titleSize = 46,
  subSize = 15,
  align = "left",
  extra,
}: {
  work: Work;
  p: Palette;
  titleSize?: number;
  subSize?: number;
  align?: "left" | "center";
  extra?: ReactNode;
}) {
  return (
    <div style={{ textAlign: align }}>
      <div
        style={{
          fontFamily: CN_SERIF,
          fontSize: titleSize,
          fontWeight: 600,
          lineHeight: 1.25,
          color: p.textPrimary,
          letterSpacing: "0.02em",
          wordBreak: "break-all",
        }}
      >
        {work.title || "未命名"}
      </div>
      <div
        style={{
          fontFamily: CN_SANS,
          fontSize: subSize,
          color: p.textSecondary,
          marginTop: 8,
          letterSpacing: "0.08em",
        }}
      >
        {[work.creator, work.year].filter(Boolean).join(" · ")}
      </div>
      {extra}
    </div>
  );
}
