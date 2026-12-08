"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const STAR_PATH =
  "M12 1.8l3.1 6.53 7.16.93-5.26 4.96 1.36 7.1L12 17.86l-6.36 3.46 1.36-7.1L1.74 9.26l7.16-.93L12 1.8z";

const FILL = "#8A6544";
const FILL_HALF = "#C9B79B";
const STROKE = "#B4AA97";
const STROKE_HOVER = "#8A6544";

/**
 * 五星半星评分输入（豆瓣式交互），存储体系为 10 分制（1~10，每星 2 分）：
 * - 悬浮到星星左半 = 预览 0.5 星（1 分），右半 = 预览整星（2 分），前面的星星同步点亮；
 * - 数字实时显示 10 分制分值，与海报一致；
 * - 点击选定，再次点击同一分值取消；移出评分区恢复已选状态。
 */
export function RatingInput({
  value,
  onChange,
}: {
  /** 10 分制存储值（1~10）。 */
  value?: number;
  /** 回写 10 分制分值；传 undefined 表示取消评分。 */
  onChange: (value: number | undefined) => void;
}) {
  // 悬浮预览的星值（0.5~5，undefined 表示未悬浮，展示已选 value 折算星值）
  const [hover, setHover] = useState<number | undefined>(undefined);
  const starValue = value != null && value > 0 ? value / 2 : undefined;
  const shown = hover ?? starValue;
  const hovering = hover !== undefined;

  return (
    <div className="mt-2 flex items-center gap-2">
      <span className="text-[9px] tracking-[0.16em] text-[#AAA295]">评分</span>
      <div
        className="flex items-center gap-[2px]"
        onMouseLeave={() => setHover(undefined)}
      >
        {Array.from({ length: 5 }).map((_, i) => {
          const fill = shown !== undefined ? Math.min(Math.max(shown - i, 0), 1) : 0;
          // 悬浮落在当前星（半星或整星）时轻微放大，给出「落点」反馈
          const active = hovering && (hover === i + 0.5 || hover === i + 1);
          return (
            <span
              key={i}
              className={cn(
                "relative inline-block h-[16px] w-[16px] transition-transform duration-150",
                active && "scale-[1.25]",
              )}
              aria-label={`${(i + 1) * 2} 分`}
            >
              {/* 星星底形（描边；悬浮态描边加深） */}
              <svg viewBox="0 0 24 24" className="absolute inset-0 h-full w-full">
                <path
                  d={STAR_PATH}
                  fill={fill >= 1 ? FILL : fill > 0 ? FILL_HALF : "none"}
                  stroke={hovering && fill === 0 ? STROKE_HOVER : STROKE}
                  strokeWidth="1.6"
                  style={{ transition: "fill 120ms ease" }}
                />
                {fill > 0 && fill < 1 ? (
                  <path
                    d={STAR_PATH}
                    fill={FILL}
                    style={{ clipPath: `inset(0 ${(1 - fill) * 100}% 0 0)` }}
                  />
                ) : null}
              </svg>
              {/* 左右两半交互区：进入即预览，点击确认 */}
              <button
                type="button"
                aria-label={`${i * 2 + 1} 分`}
                className="absolute inset-y-0 left-0 w-1/2 cursor-pointer"
                onMouseEnter={() => setHover(i + 0.5)}
                onFocus={() => setHover(i + 0.5)}
                onBlur={() => setHover(undefined)}
                onClick={() => onChange(starValue === i + 0.5 ? undefined : (i + 0.5) * 2)}
              />
              <button
                type="button"
                aria-label={`${(i + 1) * 2} 分`}
                className="absolute inset-y-0 right-0 w-1/2 cursor-pointer"
                onMouseEnter={() => setHover(i + 1)}
                onFocus={() => setHover(i + 1)}
                onBlur={() => setHover(undefined)}
                onClick={() => onChange(starValue === i + 1 ? undefined : (i + 1) * 2)}
              />
            </span>
          );
        })}
      </div>
      <span
        className={cn(
          "font-serif text-[11px] tabular-nums transition-colors duration-150",
          hovering ? "text-[#8A6544]" : "text-[#6F675A]",
        )}
      >
        {shown ? (shown * 2).toFixed(1) : "—"}
      </span>
    </div>
  );
}
