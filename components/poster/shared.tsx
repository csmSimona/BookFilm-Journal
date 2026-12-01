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
        const filled = value !== undefined && value >= i + 1;
        const half = value !== undefined && !filled && value > i;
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

export function formatRating(value?: number) {
  if (!value) return "—";
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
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
        background: p.surface,
        border: `1px solid ${p.line}`,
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
            background: p.surface,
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
}): { columns: number; rows: number; rowHeight: number; cellWidth: number } {
  let bestColumns = 1;
  let bestScore = -Infinity;

  for (let columns = 1; columns <= Math.min(count, maxColumns); columns++) {
    const rows = Math.ceil(count / columns);
    if (rows > maxRows) continue;
    const cellW = (width - (columns - 1) * gapX) / columns;
    const rowHeight = Math.min(maxRowHeight, (height - (rows - 1) * gapY) / rows);
    const coverH = rowHeight - captionH;
    if (coverH < 50) continue;
    // The rendered cover keeps a portrait ratio, so its real width is capped
    // by the row height. Maximise that width, minus a penalty for empty cells.
    const coverW = Math.min(cellW, coverH * 0.72);
    const unused = columns * rows - count;
    const score = coverW - unused * 10 + columns * 0.5;
    if (score > bestScore) {
      bestScore = score;
      bestColumns = columns;
    }
  }

  const rows = Math.ceil(count / bestColumns);
  const rowHeight = Math.min(maxRowHeight, (height - (rows - 1) * gapY) / rows);
  const availableW = (width - (bestColumns - 1) * gapX) / bestColumns;
  const cellWidth = Math.min(availableW, Math.max(120, (rowHeight - captionH) * 0.72));
  return { columns: bestColumns, rows, rowHeight, cellWidth };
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
        color: dark ? "#F4F1EA" : p.soft,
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
}: {
  p: Palette;
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        width: POSTER_W,
        height: POSTER_H,
        background: p.bg,
        color: p.ink,
        position: "relative",
        overflow: "hidden",
        boxSizing: "border-box",
        ...style,
      }}
    >
      <div className="poster-noise" />
      {children}
    </div>
  );
}
