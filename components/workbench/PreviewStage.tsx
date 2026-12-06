"use client";

import { useEffect, useMemo, useState } from "react";
import {
  useJournalStore,
  useActivePalette,
  usePeriod,
  useSetActiveTheme,
  useViewDoc,
} from "@/store/useJournalStore";
import { THEMES, MAIN_THEMES, CLASSIC_THEMES, themeFromPalette } from "@/lib/theme";
import {
  extractCoverColors,
  recommendThemes,
  buildCoverThemes,
  mergeCoverInfos,
} from "@/lib/color";
import type { CoverColorInfo } from "@/lib/color";
import { ThemePanel } from "./ThemePanel";
import { StageZoomControls, useStagePanZoom } from "./StagePanZoom";
import { TEMPLATE_GROUPS, TEMPLATE_META } from "@/lib/palettes";
import { Poster } from "@/components/poster/Poster";
import type { LayoutId, PaletteId, PosterTheme } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PreviewStage() {
  const doc = useViewDoc();
  const period = usePeriod();
  const design = useJournalStore((s) => s.design);
  const setDesign = useJournalStore((s) => s.setDesign);
  const palette = useActivePalette();
  const setTheme = useSetActiveTheme();
  const mode = useJournalStore((s) => s.mode);
  const activeKey = useJournalStore((s) => s.activeKey);
  const [themeOpen, setThemeOpen] = useState(false);
  const { stageRef, scale, offset, dragging, zoomBy, fit, actualSize, dragHandlers } =
    useStagePanZoom(1242, 1660);

  const totalWorks = doc.books.length + doc.films.length + doc.music.length;
  const layoutOptions = TEMPLATE_META[design.template].layouts.filter((option) => {
    if (design.template !== "puzzle" && (option.id === "puzzle-auto" || option.id === "puzzle-scatter")) return false;
    // 拼图模板：自动布局与散落拼图始终显示；NxN 网格选项按作品总数精确匹配
    if (design.template !== "puzzle" || option.id === "puzzle-auto" || option.id === "puzzle-scatter") return true;
    const [rows, cols] = option.id.split("x").map(Number);
    return rows * cols === totalWorks;
  });
  // 当前生效主题（预设或自定义；自定义配色不在预设 THEMES 中，由调色板反向构造）
  const activeTheme = THEMES[palette.id] ?? themeFromPalette(palette);

  // Filter groups based on mode so monthly and annual posters never mix.
  const visibleGroups = TEMPLATE_GROUPS.filter((g) =>
    mode === "annual" ? g.id === "annual" : g.id !== "annual",
  );
  const activeGroup =
    visibleGroups.find((group) => group.ids.includes(design.template)) ?? visibleGroups[0];

  // ── 月度封面主色提取：汇总本月各作品封面 → 生成浅/深两套配色 + 推荐预设 ──
  const [autoThemes, setAutoThemes] = useState<PosterTheme[]>([]);
  const [autoDominants, setAutoDominants] = useState<string[]>([]);
  const [autoRecIds, setAutoRecIds] = useState<PaletteId[]>([]);
  /** idle 提取中 / ok 成功 / failed 失败 / empty 无封面可提取。 */
  const [autoStatus, setAutoStatus] = useState<"idle" | "ok" | "failed" | "empty">("idle");
  const saveCustomTheme = useJournalStore((s) => s.saveCustomTheme);
  const coversKey = useMemo(() => {
    if (mode !== "monthly") return "";
    return [...doc.books, ...doc.films, ...doc.music]
      .map((w) => w.cover)
      .filter(Boolean)
      .join("|");
  }, [mode, doc]);
  useEffect(() => {
    let cancelled = false;
    if (mode !== "monthly") {
      setAutoThemes([]);
      setAutoDominants([]);
      setAutoRecIds([]);
      setAutoStatus("idle");
      return;
    }
    if (!coversKey) {
      setAutoThemes([]);
      setAutoDominants([]);
      setAutoRecIds([]);
      setAutoStatus("empty");
      return;
    }
    (async () => {
      const covers = coversKey.split("|");
      const infos = (
        await Promise.all(covers.slice(0, 8).map((src) => extractCoverColors(src)))
      ).filter((x): x is CoverColorInfo => Boolean(x));
      if (cancelled) return;
      const agg = mergeCoverInfos(infos);
      if (!agg) {
        setAutoThemes([]);
        setAutoDominants([]);
        setAutoRecIds([]);
        setAutoStatus("failed");
        return;
      }
      setAutoDominants(infos.map((i) => i.dominant));
      const themes = buildCoverThemes(agg, `month-${activeKey}`);
      themes.forEach((t) => saveCustomTheme(t));
      setAutoThemes(themes);
      setAutoRecIds(recommendThemes(agg, 3));
      setAutoStatus("ok");
      // 本月未手动选过主题（或已在用本月自动配色）时，自动生效浅衬配色
      const cur = useJournalStore.getState().monthThemes[activeKey];
      if (!cur || cur === themes[0].id || cur === themes[1].id) {
        useJournalStore.getState().setMonthTheme(themes[0].id);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mode, coversKey, activeKey, saveCustomTheme]);
  const autoRecommended = autoRecIds.map((id) => THEMES[id]).filter(Boolean);

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#EDE8DE]">
      {/* Template & design controls */}
      <div className="border-b border-[#DDD7CB] bg-[#F5F3EE]/60 px-5 pb-2.5 pt-2 lg:px-7">
        {/* Row 1 — series tabs + vertical rule */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {visibleGroups.map((group) => {
            const active = group.id === activeGroup.id;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setDesign({ template: group.ids[0], layout: "a" })}
                className={cn(
                  "shrink-0 whitespace-nowrap border-b-[1.5px] pb-1.5 text-[9px] tracking-[0.18em] transition-colors",
                  active
                    ? "border-[#252525] text-[#252525]"
                    : "border-transparent text-[#9A9282] hover:text-[#5B5548]",
                )}
              >
                {group.name}
                <span className="ml-1 text-[7px] tracking-[0.08em] text-[#B3AA9A]">
                  {group.cn}
                </span>
              </button>
            );
          })}
        </div>

        {/* Row 2 — template buttons, wrap freely on their own line */}
        <div className="mt-1.5 flex flex-wrap items-end gap-4 border-t border-[#DDD7CB]/70 pt-2">
          {activeGroup.ids.map((id) => {
            const active = design.template === id;
            const meta = TEMPLATE_META[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => setDesign({ template: id, layout: "a" })}
                title={`${meta.name} · ${meta.cn}`}
                className={cn(
                  "group relative shrink-0 whitespace-nowrap pb-1.5 text-left transition-colors",
                  active ? "text-[#252525]" : "text-[#9A9282] hover:text-[#5B5548]",
                )}
              >
                <span className="mr-1.5 text-[8px] tracking-[0.12em] text-[#8A6544]">
                  {meta.code}
                </span>
                <span className="text-[10px] tracking-[0.18em]">{meta.name}</span>
                <span className="ml-1 text-[7px] tracking-[0.08em] text-[#B3AA9A]">
                  {meta.cn}
                </span>
                <span
                  className={cn(
                    "absolute bottom-0 left-0 h-[1.5px] w-full origin-left transition-transform",
                    active ? "scale-x-100 bg-[#252525]" : "scale-x-0 bg-transparent",
                  )}
                />
              </button>
            );
          })}
        </div>

        {/* Row 3 — theme + layout + hint */}
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3 pt-1.5">
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex items-center gap-2.5">
              <span className="u-label text-[7px]!">主题</span>
              <button
                type="button"
                onClick={() => setThemeOpen((v) => !v)}
                className={cn(
                  "flex items-center gap-2 border px-2 py-[3px] transition-colors",
                  themeOpen
                    ? "border-[#252525] bg-[#252525] text-[#F5F3EE]"
                    : "border-[#D8D1C2] text-[#5B5548] hover:border-[#B9AC94] hover:text-[#252525]",
                )}
              >
                <span className="flex items-center gap-[2px]">
                  {[activeTheme.colors.background, activeTheme.colors.accent, activeTheme.colors.textPrimary].map(
                    (color, i) => (
                      <span
                        key={i}
                        className="h-[9px] w-[9px] border border-black/10"
                        style={{ background: color }}
                      />
                    ),
                  )}
                </span>
                <span className="text-[10px] tracking-[0.1em]">{activeTheme.name}</span>
                <span className="hidden text-[7px] tracking-[0.14em] opacity-60 sm:inline">
                  {activeTheme.latinName}
                </span>
                <span className="text-[8px] leading-none opacity-60">{themeOpen ? "▴" : "▾"}</span>
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="u-label text-[7px]!">布局</span>
              <div className="flex items-center">
                {layoutOptions.map((option, index) => {
                  const active = design.layout === (option.id as LayoutId);
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setDesign({ layout: option.id as LayoutId })}
                      className={cn(
                        "border px-2 py-[3px] text-[9px] tracking-[0.1em] transition-colors",
                        active
                          ? "border-[#252525] bg-[#252525] text-[#F5F3EE]"
                          : "border-[#D8D1C2] text-[#8C8577] hover:border-[#B9AC94] hover:text-[#252525]",
                        index > 0 && "border-l-0",
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <span className="hidden shrink-0 text-[7.5px] tracking-[0.14em] text-[#B3AA9A] sm:block">
            {TEMPLATE_META[design.template].hint}
          </span>
        </div>
      </div>

      {/* Stage — 滚轮缩放 / 拖动平移 */}
      <div
        ref={stageRef}
        {...dragHandlers}
        className={cn(
          "relative min-h-0 flex-1 overflow-hidden",
          dragging ? "cursor-grabbing" : "cursor-grab",
        )}
        style={{ touchAction: "none" }}
      >
        {/* 主题配色浮层：与单本作品一致，悬浮于舞台左上角，调色过程中海报保持可见 */}
        {themeOpen ? (
          <ThemePanel
            activeId={palette.id}
            baseColors={activeTheme.colors}
            onApply={(id) => setTheme(id)}
            themes={[...MAIN_THEMES, ...CLASSIC_THEMES]}
            auto={
              mode === "monthly" && autoThemes.length > 0
                ? {
                    label: "月度提取配色 · AUTO",
                    hint: "由本月各作品封面主色汇总生成；可点击切换浅衬 / 深衬",
                    items: autoThemes,
                    dots: autoDominants,
                  }
                : undefined
            }
            recommend={
              mode === "monthly" && autoRecommended.length > 0
                ? { hint: "依据本月封面主色推荐，点击即可采用", items: autoRecommended }
                : undefined
            }
            notice={
              mode === "monthly" && autoStatus === "failed" ? (
                <div className="text-[9px] tracking-[0.06em] text-[#A45D64]">
                  封面主色提取失败：封面图片无法跨域读取（已尝试代理仍未成功），请改用本地上传的封面
                </div>
              ) : mode === "monthly" && autoStatus === "empty" ? (
                <div className="text-[9px] tracking-[0.06em] text-[#B3AA9A]">
                  本月还没有带封面的作品——补充封面后可自动按主色生成配色
                </div>
              ) : null
            }
            note={
              mode === "annual"
                ? "主题按「年份 + 海报类型」独立保存"
                : "主题按月份独立保存，切换月份互不影响"
            }
            onClose={() => setThemeOpen(false)}
          />
        ) : null}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, rgba(37,37,37,0.055) 1px, transparent 0)",
            backgroundSize: "22px 22px",
          }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="relative"
            style={{
              width: Math.round(1242 * scale),
              height: Math.round(1660 * scale),
              transform: `translate(${offset.x}px, ${offset.y}px)`,
            }}
          >
            <div
              className="absolute left-0 top-0 overflow-hidden bg-white shadow-[0_26px_60px_-30px_rgba(37,37,37,0.45)] ring-1 ring-black/5"
              style={{
                width: 1242,
                height: 1660,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }}
            >
              <Poster doc={doc} design={design} palette={palette} period={period} />
            </div>
          </div>
        </div>
        <StageZoomControls
          scale={scale}
          onZoomIn={() => zoomBy(1.25)}
          onZoomOut={() => zoomBy(1 / 1.25)}
          onFit={fit}
          onActual={actualSize}
        />
      </div>

      <div className="flex items-center justify-between px-6 pb-3 pt-1">
        <span className="u-label text-[7.5px]!">
          PREVIEW — {TEMPLATE_META[design.template].cn}
        </span>
        <span className="u-label text-[7.5px]!">1242 × 1660 PX · 3 : 4</span>
      </div>
    </div>
  );
}
