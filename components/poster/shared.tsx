"use client";

import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { Palette, Work } from "@/lib/types";

export const SERIF = "var(--font-playfair), 'Noto Serif SC', Georgia, serif";
export const CN_SERIF = "'Noto Serif SC', var(--font-playfair), Georgia, serif";
export const SANS = "var(--font-inter), 'Noto Sans SC', system-ui, sans-serif";
export const CN_SANS = "'Noto Sans SC', var(--font-inter), system-ui, sans-serif";

export const POSTER_W = 1242;
export const POSTER_H = 1660;

export function micro(p: Palette, extra?: CSSProperties): CSSProperties {
  return {
    fontFamily: SANS,
    fontSize: 10,
    fontWeight: 500,
    letterSpacing: "0.26em",
    textTransform: "uppercase",
    color: p.soft,
    lineHeight: 1.4,
    ...extra,
  };
}

export function Rule({ p, style }: { p: Palette; style?: CSSProperties }) {
  return <div style={{ height: 1, background: p.line, width: "100%", ...style }} />;
}

/**
 * Render a "、" separated month list without breaking inside a month name,
 * appending a suffix to the final segment (e.g. "一月、三月作品收藏集").
 */
export function SegmentedText({ text, suffix = "" }: { text: string; suffix?: string }) {
  const parts = text ? text.split("、") : [];
  if (parts.length <= 1) {
    return (
      <>
        {text}
        {suffix}
      </>
    );
  }
  return (
    <>
      {parts.map((part, i) => (
        <span key={i} style={{ display: "inline-block", whiteSpace: "nowrap" }}>
          {part}
          {i < parts.length - 1 ? "、" : suffix}
        </span>
      ))}
    </>
  );
}

export function Dot({ p, style }: { p: Palette; style?: CSSProperties }) {
  return (
    <span
      style={{
        display: "inline-block",
        width: 5,
        height: 5,
        background: p.accent,
        verticalAlign: "middle",
        ...style,
      }}
    />
  );
}

export function RatingMarks({
  value,
  p,
  size = 5,
  gap = 3,
}: {
  value?: number;
  p: Palette;
  size?: number;
  gap?: number;
}) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap }}>
      {Array.from({ length: 5 }).map((_, i) => {
        // value 为 10 分制：每颗星 2 分，半星按 opacity 弱化
        const filled = value !== undefined && value >= (i + 1) * 2;
        const half = value !== undefined && !filled && value > i * 2;
        return (
          <span
            key={i}
            style={{
              width: size,
              height: size,
              borderRadius: 999,
              background: filled ? p.accent : "transparent",
              border: `1px solid ${filled ? p.accent : p.soft}`,
              opacity: half ? 0.55 : 1,
              display: "inline-block",
            }}
          />
        );
      })}
    </span>
  );
}

/** 存储为 10 分制（1~10），直接展示一位小数。 */
export function formatRating(value?: number) {
  if (!value) return "—";
  return value.toFixed(1);
}

export function Cover({
  work,
  p,
  style,
  imgStyle,
  rounded = false,
  fit = "cover",
}: {
  work: Work;
  p: Palette;
  style?: CSSProperties;
  imgStyle?: CSSProperties;
  rounded?: boolean;
  fit?: "cover" | "contain";
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(work.cover) && failedSrc !== work.cover;

  return (
    <div
      style={{
        position: "relative",
        overflow: "hidden",
        background: p.coverBackground,
        border: `1px solid ${p.divider}`,
        borderRadius: rounded ? 999 : 0,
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
        // objectPosition: "top",
            ...imgStyle,
          }}
        />
      ) : (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            background: p.coverBackground,
          }}
        >
          <div
            style={{
              width: 26,
              height: 1,
              background: p.accent,
              opacity: 0.6,
            }}
          />
          <div
            style={{
              fontFamily: CN_SERIF,
              fontSize: 34,
              color: p.accent,
              lineHeight: 1,
            }}
          >
            {(work.title || "书").trim().slice(0, 1)}
          </div>
          <div style={micro(p, { fontSize: 7, letterSpacing: "0.2em" })}>NO COVER</div>
        </div>
      )}
    </div>
  );
}

/**
 * Pick a grid that fits every work into the available area while keeping
 * covers close to a portrait ratio. Returns the column count and row height.
 *
 * Handles edge cases gracefully:
 * - If count > columns × maxRows, silently caps count so no negative heights occur.
 * - Minimum rowHeight is 50px (otherwise the column count search skips).
 * - cellWidth floor is 100px so covers never become unreadably small.
 */
export function fitCoverGrid({
  count,
  width,
  height,
  gapX,
  gapY,
  captionH,
  maxColumns = 6,
  maxRows = 8,
  maxRowHeight = 440,
  minRowHeight = 60,
}: {
  count: number;
  width: number;
  height: number;
  gapX: number;
  gapY: number;
  captionH: number;
  maxColumns?: number;
  maxRows?: number;
  maxRowHeight?: number;
  minRowHeight?: number;
}): { columns: number; rows: number; rowHeight: number; cellWidth: number; fitCount: number } {
  if (count <= 0) return { columns: 1, rows: 1, rowHeight: 0, cellWidth: 0, fitCount: 0 };

  // Silently cap count so the optimizer never picks a column that produces
  // more rows than maxRows. This also keeps fitCoverGrid from returning
  // negative rowHeight when there are more works than the grid can hold.
  const fitCount = Math.min(count, maxColumns * maxRows);

  let bestColumns = 1;
  let bestScore = -Infinity;
  let foundAny = false;

  for (let columns = 1; columns <= Math.min(fitCount, maxColumns); columns++) {
    const rows = Math.ceil(fitCount / columns);
    if (rows > maxRows) continue;
    const cellW = (width - (columns - 1) * gapX) / columns;
    const rowHeight = Math.min(maxRowHeight, (height - (rows - 1) * gapY) / rows);
    const coverH = rowHeight - captionH;
    if (coverH < minRowHeight - captionH) continue;
    foundAny = true;
    // The rendered cover keeps a portrait ratio, so its real width is capped
    // by the row height. Maximise that width, minus a penalty for empty cells.
    const coverW = Math.min(cellW, coverH * 0.72);
    const unused = columns * rows - fitCount;
    const score = coverW - unused * 10 + columns * 0.5;
    if (score > bestScore) {
      bestScore = score;
      bestColumns = columns;
    }
  }

  // Fallback: if every column layout would drop below minRowHeight (i.e.
  // we have more works than can possibly fit), pick the widest grid that
  // still caps rows at maxRows and tolerate the slightly smaller cover.
  if (!foundAny) {
    for (let columns = maxColumns; columns >= 1; columns--) {
      const rows = Math.ceil(fitCount / columns);
      if (rows <= maxRows) {
        bestColumns = columns;
        break;
      }
    }
  }

  const rows = Math.ceil(fitCount / bestColumns);
  const rowHeight = Math.min(maxRowHeight, (height - (rows - 1) * gapY) / rows);
  const availableW = (width - (bestColumns - 1) * gapX) / bestColumns;
  const cellWidth = Math.min(availableW, Math.max(100, (rowHeight - captionH) * 0.72));
  return { columns: bestColumns, rows, rowHeight, cellWidth, fitCount };
}

export function IndexLabel({
  index,
  p,
  dark = false,
}: {
  index: number;
  p: Palette;
  dark?: boolean;
}) {
  return (
    <span
      style={{
        fontFamily: SANS,
        fontSize: 8,
        letterSpacing: "0.18em",
        color: dark ? p.background : p.textSecondary,
        fontWeight: 500,
      }}
    >
      {String(index).padStart(2, "0")}
    </span>
  );
}

export function Frame({
  p,
  children,
  style,
  width = POSTER_W,
  height = POSTER_H,
  noise = true,
}: {
  p: Palette;
  children: ReactNode;
  style?: CSSProperties;
  width?: number;
  height?: number;
  /** 噪点纹理；票根类模板传 false 保持纯色背景，保证打孔/撕口效果干净。 */
  noise?: boolean;
}) {
  return (
    <div
      className="poster-frame theme-fade"
      style={{
        width,
        height,
        background: p.background,
        color: p.textPrimary,
        position: "relative",
        overflow: "hidden",
        boxSizing: "border-box",
        // 预览区拖动时不选中海报内文字（导出为位图渲染，不受影响）
        userSelect: "none",
        WebkitUserSelect: "none",
        ...style,
      }}
    >
      {noise ? <div className="poster-noise" /> : null}
      {children}
    </div>
  );
}
