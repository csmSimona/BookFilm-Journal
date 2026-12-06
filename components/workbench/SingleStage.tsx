"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  useJournalStore,
  useSinglePalette,
  useSingleWork,
  useWorkSerial,
} from "@/store/useJournalStore";
import { THEMES, MAIN_THEMES, CLASSIC_THEMES, themeFromPalette } from "@/lib/theme";
import { SINGLE_BOOK_TEMPLATES, SINGLE_FILM_TEMPLATES } from "@/lib/palettes";
import { extractCoverColors, recommendThemes, buildCoverThemes } from "@/lib/color";
import { SinglePoster } from "@/components/poster/single/SinglePoster";
import {
  isBlurStage,
  singlePosterHeight,
  ticketBodyWidth,
  ticketLayout,
} from "@/components/poster/single/shared";
import type { PaletteId, SingleTemplateId } from "@/lib/types";
import type { PosterTheme } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ThemePanel } from "./ThemePanel";
import { StageZoomControls, useStagePanZoom } from "./StagePanZoom";

/** 单本作品海报预览区：模板切换 + 配色切换 + 实时预览（滚轮缩放 / 拖动）。 */
export function SingleStage() {
  const single = useSingleWork();
  const singleCategory = useJournalStore((s) => s.singleCategory);
  const metas = useJournalStore((s) => s.singleMetas);
  const setSingleTemplate = useJournalStore((s) => s.setSingleTemplate);
  const setSingleTheme = useJournalStore((s) => s.setSingleTheme);
  const palette = useSinglePalette();
  // 配色面板默认收起，点击「主题」按钮展开为舞台左上角浮层；
  // 面板悬浮在预览区之上，调配色过程中海报始终可见，点 ✕ 或按钮收起
  const [themeOpen, setThemeOpen] = useState(false);
  /** 采用一套配色（面板保持展开，便于连续对比）。 */
  const applyTheme = (id: PaletteId) => {
    setSingleTheme(id);
  };
  const templateOptions = singleCategory === "books" ? SINGLE_BOOK_TEMPLATES : SINGLE_FILM_TEMPLATES;
  const meta = single ? metas[single.work.id] : undefined;
  // 氛围衬纸开关（兼容 legacy ticketVariant "blur"）
  const blurStage = isBlurStage(meta ?? {});
  const activeTemplate: SingleTemplateId =
    meta?.template ?? (singleCategory === "books" ? "book_ticket" : "film_ticket");
  // 仅票根模式：预览/导出只保留票根本体（无衬纸），打孔位置透明（按作品持久化）
  const ticketOnly = Boolean(meta?.ticketOnly);
  const setSingleMeta = useJournalStore((s) => s.setSingleMeta);
  // 当前生效主题（预设或自定义；自定义配色不在预设 THEMES 中，由调色板反向构造）
  const activeTheme = THEMES[palette.id] ?? themeFromPalette(palette);
  // 当年同类记录序号（第 N 本 / 共 M 本）；仅书籍票根使用，无数据为 null
  const serial = useWorkSerial(single?.work.id);
  // 票根模板评论过长时画布自动加高；横向排版以 4:3 为基准并允许超宽，其余为 3:4
  const horizontalTicket =
    (activeTemplate === "book_ticket" || activeTemplate === "film_ticket") &&
    meta?.ticketVariant === "horizontal";
  const posterH = single
    ? singlePosterHeight(activeTemplate, single.work, meta ?? {}, serial)
    : 1660;
  // 仅票根与横向完整海报均按实际渲染测量，保证超宽内容使用真实画布宽度
  const ticketWrapRef = useRef<HTMLDivElement>(null);
  const [ticketSize, setTicketSize] = useState({ width: 780, height: 1400 });
  useLayoutEffect(() => {
    if (!ticketOnly && !horizontalTicket) return;
    const el = ticketWrapRef.current;
    if (!el) return;
    const update = () =>
      setTicketSize({
        width: el.offsetWidth || (ticketOnly ? ticketBodyWidth(meta ?? {}) : 1242),
        height: el.offsetHeight || (ticketOnly ? 1400 : posterH),
      });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ticketOnly, horizontalTicket, meta, posterH]);
  const stageW = ticketOnly
    ? ticketSize.width
    : horizontalTicket
      ? Math.max(1242, ticketSize.width)
      : 1242;
  const stageH = ticketOnly ? ticketSize.height : posterH;
  const { stageRef, scale, offset, dragging, zoomBy, fit, actualSize, dragHandlers } =
    useStagePanZoom(stageW, stageH);

  // 封面主色提取 → 自动生成「主色浅衬 / 主色深衬」两套配色并保存为自定义配色；
  // 作品尚未选择配色（或仍在使用上一版生成配色）时自动生效于海报
  const [recIds, setRecIds] = useState<PaletteId[]>([]);
  const [coverDominant, setCoverDominant] = useState<string | null>(null);
  const [coverThemes, setCoverThemes] = useState<PosterTheme[]>([]);
  /** 提取状态：idle 无封面可提取 / ok 成功 / failed 失败（外链跨域等）。 */
  const [coverStatus, setCoverStatus] = useState<"idle" | "ok" | "failed">("idle");
  const coverSrc = single?.work.cover;
  const workId = single?.work.id;
  const saveCustomTheme = useJournalStore((s) => s.saveCustomTheme);
  useEffect(() => {
    let cancelled = false;
    if (!coverSrc || !workId) {
      setRecIds([]);
      setCoverDominant(null);
      setCoverThemes([]);
      setCoverStatus("idle");
      return;
    }
    setCoverStatus("idle");
    extractCoverColors(coverSrc).then((info) => {
      if (cancelled) return;
      if (info) {
        setCoverDominant(info.dominant);
        setRecIds(recommendThemes(info, 3));
        const themes = buildCoverThemes(info, workId);
        themes.forEach((t) => saveCustomTheme(t));
        setCoverThemes(themes);
        const lightId = `cover-${workId}-l`;
        const darkId = `cover-${workId}-d`;
        const current = useJournalStore.getState().singleMetas[workId]?.palette;
        if (!current || current === lightId || current === darkId) {
          const preferred = current === darkId ? themes[1] : themes[0];
          if (preferred) useJournalStore.getState().setSingleTheme(preferred.id);
        }
      } else {
        setCoverDominant(null);
        setRecIds([]);
        setCoverThemes([]);
        setCoverStatus("failed");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [coverSrc, workId, saveCustomTheme]);
  const recommended = recIds.map((id) => THEMES[id]).filter(Boolean);

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#EDE8DE]">
      {/* 模板切换 */}
      <div className="border-b border-[#DDD7CB] bg-[#F5F3EE]/60 px-5 pb-2.5 pt-2 lg:px-7">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-1">
          {templateOptions.map((option) => {
            const active = activeTemplate === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setSingleTemplate(option.id)}
                title={`${option.name} · ${option.cn}`}
                className={cn(
                  "group relative shrink-0 whitespace-nowrap pb-1.5 text-left transition-colors",
                  active ? "text-[#252525]" : "text-[#9A9282] hover:text-[#5B5548]",
                )}
              >
                <span className="text-[10px] tracking-[0.16em]">{option.name}</span>
                <span className="ml-1 text-[7.5px] tracking-[0.08em] text-[#B3AA9A]">{option.cn}</span>
                <span
                  className={cn(
                    "absolute bottom-0 left-0 h-[1.5px] w-full origin-left transition-transform",
                    active ? "scale-x-100 bg-[#252525]" : "scale-x-0 bg-transparent",
                  )}
                />
              </button>
            );
          })}

          {/* 票根排版切换：经典（封面居中） / 上下分栏 / 横向排版 */}
          {activeTemplate === "book_ticket" || activeTemplate === "film_ticket" ? (
            <div className="flex shrink-0 items-center gap-1">
              {(
                [
                  ["classic", "经典票根"],
                  ["split", "上下分栏"],
                  ["horizontal", "横向排版"],
                ] as const
              ).map(([variant, label]) => (
                <button
                  key={variant}
                  type="button"
                  disabled={!single}
                  onClick={() => single && setSingleMeta(single.work.id, { ticketVariant: variant })}
                  title={
                    variant === "split"
                      ? "上半部分铺满封面，左右打孔 + 横线分隔，下半部分展示作品信息"
                      : variant === "horizontal"
                        ? "左半部分封面，竖向撕票线分隔，右半部分展示作品信息"
                        : "封面居中展示，书名在上、撕票线在下"
                  }
                  className={cn(
                    "border px-2 py-[3px] text-[10px] tracking-[0.12em] transition-colors disabled:opacity-40",
                    ticketLayout(meta ?? {}) === variant
                      ? "border-[#252525] bg-[#252525] text-[#F5F3EE]"
                      : "border-[#D8D1C2] text-[#5B5548] hover:border-[#B9AC94] hover:text-[#252525]",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : null}

          {/* 票根收藏专属开关：氛围衬纸（模糊封面衬纸背景） + 仅票根（无衬纸透明导出） */}
          {activeTemplate === "book_ticket" || activeTemplate === "film_ticket" ? (
            <div className="ml-auto flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                disabled={!single}
                onClick={() =>
                  single &&
                  setSingleMeta(single.work.id, {
                    blurStage: !blurStage,
                    // legacy ticketVariant "blur" 一并归一化为 classic
                    ticketVariant:
                      (meta?.ticketVariant as string | undefined) === "blur"
                        ? "classic"
                        : meta?.ticketVariant,
                  })
                }
                title="氛围衬纸：衬纸背景改为封面放大模糊，票根打孔真实透出模糊背景（可与任意排版叠加）"
                className={cn(
                  "flex shrink-0 items-center gap-1.5 border px-2 py-[3px] text-[10px] tracking-[0.12em] transition-colors disabled:opacity-40",
                  blurStage
                    ? "border-[#252525] bg-[#252525] text-[#F5F3EE]"
                    : "border-[#D8D1C2] text-[#5B5548] hover:border-[#B9AC94] hover:text-[#252525]",
                )}
              >
                <span
                  className={cn(
                    "h-[8px] w-[8px] rounded-full border",
                    blurStage ? "border-[#F5F3EE] bg-[#F5F3EE]" : "border-[#B3AA9A] bg-transparent",
                  )}
                />
                氛围衬纸
              </button>
              <button
                type="button"
                disabled={!single}
                onClick={() => single && setSingleMeta(single.work.id, { ticketOnly: !ticketOnly })}
                title="仅票根：预览与导出去掉衬纸海报背景，打孔位置透明"
                className={cn(
                  "flex shrink-0 items-center gap-1.5 border px-2 py-[3px] text-[10px] tracking-[0.12em] transition-colors disabled:opacity-40",
                  ticketOnly
                    ? "border-[#252525] bg-[#252525] text-[#F5F3EE]"
                    : "border-[#D8D1C2] text-[#5B5548] hover:border-[#B9AC94] hover:text-[#252525]",
                )}
              >
                <span
                  className={cn(
                    "h-[8px] w-[8px] rounded-full border",
                    ticketOnly ? "border-[#F5F3EE] bg-[#F5F3EE]" : "border-[#B3AA9A] bg-transparent",
                  )}
                />
                仅票根
              </button>
            </div>
          ) : null}
        </div>

        {/* 配色切换 */}
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3 border-t border-[#DDD7CB]/70 pt-1.5">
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
          <span className="hidden shrink-0 text-[7.5px] tracking-[0.14em] text-[#B3AA9A] sm:block">
            {templateOptions.find((t) => t.id === activeTemplate)?.hint}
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
        {/* 主题配色浮层：悬浮于舞台左上角，调色过程中海报保持可见 */}
        {themeOpen ? (
          <ThemePanel
            activeId={palette.id}
            baseColors={activeTheme.colors}
            onApply={applyTheme}
            themes={[...MAIN_THEMES, ...CLASSIC_THEMES]}
            auto={
              coverThemes.length > 0
                ? {
                    label: "提取配色 · AUTO",
                    hint: "由封面主色自动生成，已生效于海报；可点击切换浅衬 / 深衬",
                    items: coverThemes,
                    dots: coverDominant ? [coverDominant] : [],
                  }
                : undefined
            }
            recommend={
              recommended.length > 0
                ? { hint: "依据封面主色推荐，点击即可采用", items: recommended }
                : undefined
            }
            notice={
              coverStatus === "failed" ? (
                <div className="text-[9px] tracking-[0.06em] text-[#A45D64]">
                  封面主色提取失败：封面图片无法跨域读取（已尝试代理仍未成功），请改用本地上传的封面
                </div>
              ) : coverStatus === "idle" && !coverSrc && single ? (
                <div className="text-[9px] tracking-[0.06em] text-[#B3AA9A]">
                  该作品还没有封面——补充封面后可自动按主色生成配色
                </div>
              ) : null
            }
            note="主题按作品独立保存，不同作品可以使用不同配色"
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
          {single ? (
            <div
              className="relative"
              style={{
                width: Math.round(stageW * scale),
                height: Math.round(stageH * scale),
                transform: `translate(${offset.x}px, ${offset.y}px)`,
              }}
            >
              <div
                ref={ticketWrapRef}
                className={
                  ticketOnly
                    ? // 仅票根：透明预览，无白底与阴影，打孔位置透出工作台点阵背景
                      ""
                    : "absolute left-0 top-0 overflow-hidden bg-white shadow-[0_26px_60px_-30px_rgba(37,37,37,0.45)] ring-1 ring-black/5"
                }
                style={{
                  width: ticketOnly || horizontalTicket ? "fit-content" : stageW,
                  height: ticketOnly ? "auto" : stageH,
                  transform: ticketOnly ? undefined : `scale(${scale})`,
                  transformOrigin: "top left",
                }}
              >
                {ticketOnly ? (
                  <div
                    style={{
                      width: "fit-content",
                      transform: `scale(${scale})`,
                      transformOrigin: "top left",
                    }}
                  >
                    <SinglePoster
                      template={activeTemplate}
                      work={single.work}
                      meta={meta ?? {}}
                      palette={palette}
                      serial={serial}
                      ticketOnly
                    />
                  </div>
                ) : (
                  <SinglePoster
                    template={activeTemplate}
                    work={single.work}
                    meta={meta ?? {}}
                    palette={palette}
                    serial={serial}
                  />
                )}
              </div>
            </div>
          ) : (
            <div className="text-center">
              <div className="font-serif text-[18px] tracking-[0.16em] text-[#252525]">
                SINGLE WORK POSTER
              </div>
              <div className="u-label mt-3">在左侧选择一本书或一部电影开始</div>
            </div>
          )}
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
        <span className="u-label text-[7.5px]! cursor-pointer">
          PREVIEW — {single ? single.work.title || "未命名" : "未选择作品"}
          {ticketOnly ? " · 仅票根" : ""}
        </span>
        <span className="u-label text-[7.5px]!">
          {ticketOnly ? `${ticketSize.width} × ${ticketSize.height} PX · 透明背景` : `${stageW} × ${posterH} PX · ${horizontalTicket ? "4 : 3+" : "3 : 4"}`}
        </span>
      </div>
    </div>
  );
}
