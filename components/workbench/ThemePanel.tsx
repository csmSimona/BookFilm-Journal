"use client";

import type { ReactNode } from "react";
import type { PaletteId, PosterTheme, ThemeColors } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ThemeThumb } from "./ThemeThumb";
import { CustomThemeStrip } from "./CustomThemeEditor";

/** 主题选择按钮：合并配色区 / 提取与推荐区共用。 */
export function ThemeButton({
  theme,
  active,
  onClick,
}: {
  theme: PosterTheme;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={`${theme.name} · ${theme.latinName} — ${theme.description}`}
      className={cn(
        "group flex w-[62px] shrink-0 flex-col items-center gap-1 border p-1 transition-colors",
        active
          ? "border-[#252525] bg-white/80 shadow-[0_2px_0_0_#252525]"
          : "border-transparent hover:border-[#CFC7B8] hover:bg-white/40",
      )}
    >
      <ThemeThumb colors={theme.colors} width={52} />
      <span
        className={cn(
          "text-[9px] leading-none tracking-[0.06em] transition-colors",
          active ? "text-[#252525]" : "text-[#5B5548]",
        )}
      >
        {theme.name}
      </span>
      <span
        className={cn(
          "text-[6px] leading-none tracking-[0.1em] transition-colors",
          active ? "text-[#8A6544]" : "text-[#B3AA9A]",
        )}
      >
        {theme.latinName}
      </span>
      <span
        className={cn(
          "h-[3px] w-[3px] rounded-full transition-colors",
          active ? "bg-[#252525]" : "bg-transparent",
        )}
      />
    </button>
  );
}

interface ThemeRow {
  label: string;
  hint?: string;
  items: PosterTheme[];
  /** 主色圆点（提取配色区展示封面主色）。 */
  dots?: string[];
  /** 强调色标签（提取配色区）。 */
  accent?: boolean;
}

/**
 * 浮动主题面板：悬浮在预览舞台左上角，调配色过程中海报始终可见。
 * 结构：提取配色 AUTO（可选）→ 封面推荐（可选）→ 合并配色区 → 自定义配色。
 * 点击配色立即应用但不收起面板，便于连续对比；点 ✕ 或再次点「主题」按钮收起。
 */
export function ThemePanel({
  activeId,
  baseColors,
  onApply,
  themes,
  auto,
  recommend,
  notice,
  note,
  onClose,
}: {
  activeId: string;
  /** 新建自定义配色的默认基色（当前生效主题的 colors）。 */
  baseColors: ThemeColors;
  onApply: (id: PaletteId) => void;
  /** 合并后的配色区（预设主题 + 经典主题），单行横向滚动。 */
  themes: PosterTheme[];
  /** 提取配色（AUTO）行。 */
  auto?: { label: string; hint?: string; items: PosterTheme[]; dots?: string[] };
  /** 依据封面主色的推荐行。 */
  recommend?: { hint?: string; items: PosterTheme[] };
  /** 提取失败 / 无封面等提示。 */
  notice?: ReactNode;
  /** 持久化范围说明（如「主题按作品独立保存」）。 */
  note?: string;
  onClose: () => void;
}) {
  const rows: ThemeRow[] = [];
  if (auto && auto.items.length > 0) {
    rows.push({ label: auto.label, hint: auto.hint, items: auto.items, dots: auto.dots, accent: true });
  }
  if (recommend && recommend.items.length > 0) {
    rows.push({ label: "推荐 · FROM COVER", hint: recommend.hint, items: recommend.items });
  }
  rows.push({ label: "配色 · PALETTES", items: themes });

  return (
    <div
      data-wheel-scroll
      className="absolute left-4 top-4 z-50 flex max-h-[calc(100%-32px)] w-[560px] max-w-[calc(100%-32px)] flex-col border border-[#D8D1C2] bg-[#FCFAF5]/95 shadow-[0_18px_50px_-18px_rgba(37,32,24,0.4)]"
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      {/* 头部 */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#DDD7CB]/70 px-3.5 py-2">
        <span className="u-label text-[7px]!">THEME — 一键切换配色</span>
        <div className="flex items-center gap-3">
          {note ? (
            <span className="hidden text-[7.5px] tracking-[0.08em] text-[#B3AA9A] md:inline">
              {note}
            </span>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            title="收起配色面板"
            className="flex h-[16px] w-[16px] items-center justify-center border border-[#CFC7B8] text-[9px] leading-none text-[#5B5548] transition-colors hover:border-[#252525] hover:text-[#252525]"
          >
            ✕
          </button>
        </div>
      </div>

      {/* 内容（可滚动；海报在右侧保持可见） */}
      <div className="slim-scroll overflow-y-auto px-3.5 pb-3 pt-2.5">
        {notice}
        {rows.map((row) => (
          <div key={row.label} className={cn("mt-2.5 first:mt-0")}>
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={cn(
                  "text-[7.5px] tracking-[0.18em]",
                  row.accent ? "text-[#8A6544]" : "text-[#B3AA9A]",
                )}
              >
                {row.label}
              </span>
              {row.dots?.length ? (
                <span className="flex items-center gap-1">
                  {row.dots.slice(0, 5).map((color, i) => (
                    <span
                      key={i}
                      title={`封面主色 ${color}`}
                      className="h-[11px] w-[11px] rounded-full border border-black/15"
                      style={{ background: color }}
                    />
                  ))}
                </span>
              ) : null}
              {row.hint ? <span className="text-[7.5px] text-[#B3AA9A]">{row.hint}</span> : null}
            </div>
            <div className="slim-scroll mt-1.5 flex gap-2 overflow-x-auto pb-1">
              {row.items.map((theme) => (
                <ThemeButton
                  key={theme.id}
                  theme={theme}
                  active={activeId === theme.id}
                  onClick={() => onApply(theme.id as PaletteId)}
                />
              ))}
            </div>
          </div>
        ))}
        {/* 自定义配色：新建 / 编辑 / 删除，保存后立即应用并按作用域持久化 */}
        <CustomThemeStrip
          activeId={activeId}
          baseColors={baseColors}
          onApply={(id) => onApply(id as PaletteId)}
        />
      </div>
    </div>
  );
}
