"use client";

import { withAlpha } from "@/lib/theme";
import type { ThemeColors } from "@/lib/types";

/** 迷你海报的基准尺寸（缩放前）。 */
const THUMB_BASE_W = 74;
const THUMB_BASE_H = 88;

/** 主题选择器里的微型海报缩略图：用主题 token 拼出一份「迷你海报」。width 控制缩放大小。 */
export function ThemeThumb({ colors, width = THUMB_BASE_W }: { colors: ThemeColors; width?: number }) {
  const scale = width / THUMB_BASE_W;
  return (
    <div style={{ width, height: Math.round(THUMB_BASE_H * scale), overflow: "hidden" }}>
      <div
        className="relative shrink-0 overflow-hidden border"
        style={{
          width: THUMB_BASE_W,
          height: THUMB_BASE_H,
          background: colors.background,
          borderColor: colors.divider,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
      {/* 报头 */}
      <div className="flex items-baseline justify-between px-1.5 pt-1.5">
        <span
          style={{ color: colors.textPrimary, fontFamily: "var(--font-cn)", fontSize: 9, lineHeight: 1.2 }}
        >
          十一月
        </span>
        <span style={{ color: colors.accent, fontSize: 5, letterSpacing: "0.14em" }}>VOL.11</span>
      </div>
      <div style={{ height: 1, background: colors.divider, margin: "4px 6px 0" }} />
      {/* 封面组 */}
      <div className="mt-1 flex gap-1 px-1.5">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: 20,
              background: i === 1 ? colors.surface : colors.coverBackground,
              border: `0.5px solid ${colors.divider}`,
            }}
          />
        ))}
      </div>
      {/* 统计数字 */}
      <div className="flex items-end justify-between px-1.5 pt-1.5">
        <span
          style={{
            color: colors.accent,
            fontFamily: "var(--font-serif)",
            fontSize: 14,
            lineHeight: 0.9,
            fontWeight: 600,
          }}
        >
          11
        </span>
        <span style={{ color: colors.muted, fontSize: 4.5, letterSpacing: "0.1em" }}>
          BOOKS 03 · FILMS 05
        </span>
      </div>
      {/* 正文行 */}
      <div className="mt-1 space-y-[3px] px-1.5 pb-1.5">
        <div style={{ height: 2, width: "82%", background: withAlpha(colors.textSecondary, 0.55) }} />
        <div style={{ height: 2, width: "58%", background: withAlpha(colors.textSecondary, 0.35) }} />
      </div>
      {/* 装饰页脚 */}
      <div className="flex items-center justify-between px-1.5 pb-1.5">
        <div style={{ width: 12, height: 1, background: colors.decorative }} />
        <div
          style={{
            width: 5,
            height: 5,
            borderRadius: 999,
            background: colors.accentSecondary,
          }}
        />
      </div>
      </div>
    </div>
  );
}
