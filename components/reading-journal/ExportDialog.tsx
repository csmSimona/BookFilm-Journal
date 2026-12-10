"use client";

import { useEffect, useMemo, useState } from "react";
import type { JournalBook } from "@/lib/reading-journal/types";
import type { MarkerSelection } from "@/lib/reading-journal/markers";
import { ACCENT, LINE, SOFT } from "./pages/shared";

/** 书籍年份（读完日期优先，无则开始日期） */
const yearOf = (b: JournalBook) => (b.finishDate || b.startDate || "").slice(0, 4);

/**
 * EPUB 导出范围选择：全部 / 按年份 / 挑选书籍。
 * 选中集合实时计算，确认后交给 downloadEpub 装订导出。
 * 标识样式在主界面工具栏配置（应用级状态），导出沿用同一配置。
 */
export function ExportDialog({
  open,
  books,
  exporting,
  markers,
  variant = "journal",
  onClose,
  onExport,
}: {
  open: boolean;
  books: JournalBook[];
  exporting: boolean;
  /** 书摘/想法标识样式（应用级配置，来自工具栏面板） */
  markers: MarkerSelection;
  /** journal：导出可阅读文件（EPUB/HTML）；data：导出模板格式数据（Excel/JSON） */
  variant?: "journal" | "data";
  onClose: () => void;
  onExport: (
    selected: JournalBook[],
    embedFont: boolean,
    markers: MarkerSelection,
    format: "epub" | "html" | "excel" | "json",
  ) => void;
}) {
  const isData = variant === "data";
  const [mode, setMode] = useState<"all" | "year" | "books">("all");
  /** 是否内嵌手写字体进导出文件（false 时回退系统衬线，体积小 ~11MB） */
  const [embedFont, setEmbedFont] = useState(true);
  /** 手写字体说明气泡是否展开（悬浮 ⓘ 显示） */
  const [fontTipOpen, setFontTipOpen] = useState(false);
  /** 按年份模式下选中的年份集合（默认全选） */
  const [years, setYears] = useState<Set<string>>(new Set());
  /** 挑选书籍模式下选中的书目 id 集合（默认全选） */
  const [picked, setPicked] = useState<Set<string>>(new Set());
  /** 挑选书籍模式下收起的年份分组 */
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  /** 书籍按年份分组（未分类排最后） */
  const grouped = useMemo(() => {
    const map = new Map<string, JournalBook[]>();
    for (const b of books) {
      const y = yearOf(b);
      const key = /^\d{4}$/.test(y) ? y : "未分类";
      const list = map.get(key);
      if (list) list.push(b);
      else map.set(key, [b]);
    }
    return [...map.entries()].sort((a, b) => {
      if (a[0] === "未分类") return 1;
      if (b[0] === "未分类") return -1;
      return b[0].localeCompare(a[0]);
    });
  }, [books]);

  const yearList = useMemo(() => {
    const ys = new Set<string>();
    for (const b of books) {
      const y = yearOf(b);
      if (/^\d{4}$/.test(y)) ys.add(y);
    }
    return [...ys].sort();
  }, [books]);

  /** 打开时重置为全选 */
  useEffect(() => {
    if (open) {
      setMode("all");
      setYears(new Set(yearList));
      setPicked(new Set(books.map((b) => b.id)));
    }
  }, [open, yearList, books]);

  const selected = useMemo(() => {
    if (mode === "all") return books;
    if (mode === "year") return books.filter((b) => years.has(yearOf(b)));
    return books.filter((b) => picked.has(b.id));
  }, [mode, books, years, picked]);

  if (!open) return null;

  const toggleYear = (y: string) =>
    setYears((prev) => {
      const next = new Set(prev);
      if (next.has(y)) next.delete(y);
      else next.add(y);
      return next;
    });

  const toggleBook = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const modeTab = (value: "all" | "year" | "books", label: string) => (
    <button
      key={value}
      type="button"
      onClick={() => setMode(value)}
      style={{
        fontSize: 12,
        letterSpacing: ".08em",
        padding: "7px 16px",
        cursor: "pointer",
        border: `1px solid ${mode === value ? ACCENT : LINE}`,
        background: mode === value ? "rgba(62,95,85,.08)" : "#FFFFFF",
        color: mode === value ? ACCENT : "#3D4446",
        fontWeight: mode === value ? 600 : 400,
      }}
    >
      {label}
    </button>
  );

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        background: "rgba(37,42,43,.28)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !exporting) onClose();
      }}
    >
      <div
        style={{
          width: 560,
          maxHeight: "86vh",
          display: "flex",
          flexDirection: "column",
          background: "#FFFFFF",
          color: "#252A2B",
          boxShadow: "0 24px 60px rgba(37,42,43,.18)",
          fontFamily: "var(--font-noto-serif-sc), serif",
        }}
      >
        {/* 头部 */}
        <div style={{ padding: "18px 24px 14px", borderBottom: `1px solid ${LINE}` }}>
          <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: ".08em" }}>
            {isData ? "导出数据" : "导出手账"}
          </div>
          <div
            style={{
              fontSize: 11,
              color: SOFT,
              letterSpacing: ".04em",
              marginTop: 4,
              display: "flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <span>
              {isData
                ? "按导入模板格式导出书目与书摘数据，可通过「导入数据」向导导回"
                : "选择要装订进文件的书目；EPUB 供阅读器阅读，HTML 可在浏览器直接打开并搜索"}
            </span>
          </div>
        </div>

        {/* 范围模式 */}
        <div style={{ display: "flex", gap: 8, padding: "14px 24px 0" }}>
          {modeTab("all", "全部")}
          {modeTab("year", "按年份")}
          {modeTab("books", "挑选书籍")}
        </div>

        {/* 选择区 */}
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "14px 24px" }}>
          {mode === "all" && (
            <div style={{ fontSize: 12.5, color: "#3D4446", lineHeight: 2 }}>
              将导出全部 {books.length} 本书的阅读记录。
            </div>
          )}

          {mode === "year" && (
            <div>
              <div style={{ fontSize: 11, color: SOFT, letterSpacing: ".08em", marginBottom: 10 }}>
                年份（读完日期归类）
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {yearList.map((y) => {
                  const active = years.has(y);
                  const count = books.filter((b) => yearOf(b) === y).length;
                  return (
                    <button
                      key={y}
                      type="button"
                      onClick={() => toggleYear(y)}
                      style={{
                        fontSize: 12,
                        letterSpacing: ".06em",
                        padding: "6px 14px",
                        cursor: "pointer",
                        border: `1px solid ${active ? ACCENT : LINE}`,
                        background: active ? "rgba(62,95,85,.08)" : "#FFFFFF",
                        color: active ? ACCENT : SOFT,
                      }}
                    >
                      {y} 年 · {count} 本
                    </button>
                  );
                })}
                {yearList.length === 0 && (
                  <div style={{ fontSize: 12, color: SOFT }}>暂无带年份的书目</div>
                )}
              </div>
            </div>
          )}

          {mode === "books" && (
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 10,
                }}
              >
                <span style={{ fontSize: 11, color: SOFT, letterSpacing: ".08em" }}>书目清单（按年份）</span>
                <button
                  type="button"
                  onClick={() =>
                    setPicked((prev) => (prev.size === books.length ? new Set() : new Set(books.map((b) => b.id))))
                  }
                  style={{
                    fontSize: 11,
                    color: ACCENT,
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    letterSpacing: ".06em",
                  }}
                >
                  {picked.size === books.length ? "全不选" : "全选"}
                </button>
              </div>
              <div style={{ display: "grid", gap: 8 }}>
                {grouped.map(([year, list]) => {
                  const pickedCount = list.filter((b) => picked.has(b.id)).length;
                  const allPicked = pickedCount === list.length;
                  const somePicked = pickedCount > 0 && !allPicked;
                  const isCollapsed = collapsed.has(year);
                  return (
                    <div key={year}>
                      {/* 年份行：勾选整年 + 展开/收起 */}
                      <div
                        onClick={() => {
                          setPicked((prev) => {
                            const next = new Set(prev);
                            for (const b of list) {
                              if (allPicked) next.delete(b.id);
                              else next.add(b.id);
                            }
                            return next;
                          });
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          padding: "7px 12px",
                          cursor: "pointer",
                          background: "rgba(37,42,43,.035)",
                          border: `1px solid ${LINE}`,
                        }}
                      >
                        <span
                          style={{
                            flexShrink: 0,
                            width: 14,
                            height: 14,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 10,
                            color: "#FFFFFF",
                            background: allPicked ? ACCENT : somePicked ? "rgba(62,95,85,.45)" : "transparent",
                            border: `1px solid ${allPicked || somePicked ? ACCENT : "#C4CBC9"}`,
                          }}
                        >
                          {allPicked ? "✓" : somePicked ? "–" : ""}
                        </span>
                        <span style={{ fontSize: 12.5, fontWeight: 600, letterSpacing: ".04em" }}>
                          {year === "未分类" ? year : `${year} 年`}
                        </span>
                        <span style={{ fontSize: 11, color: SOFT }}>
                          {pickedCount} / {list.length} 本
                        </span>
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            setCollapsed((prev) => {
                              const next = new Set(prev);
                              if (next.has(year)) next.delete(year);
                              else next.add(year);
                              return next;
                            });
                          }}
                          style={{
                            marginLeft: "auto",
                            fontSize: 10,
                            color: SOFT,
                            cursor: "pointer",
                            padding: "2px 6px",
                          }}
                        >
                          {isCollapsed ? "▸ 展开" : "▾ 收起"}
                        </span>
                      </div>
                      {/* 书籍行 */}
                      {!isCollapsed && (
                        <div style={{ display: "grid", gap: 5, marginTop: 5, paddingLeft: 22 }}>
                          {list.map((b) => {
                            const active = picked.has(b.id);
                            return (
                              <label
                                key={b.id}
                                onClick={() => toggleBook(b.id)}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 10,
                                  padding: "6px 12px",
                                  cursor: "pointer",
                                  border: `1px solid ${active ? ACCENT : LINE}`,
                                  background: active ? "rgba(62,95,85,.06)" : "#FFFFFF",
                                }}
                              >
                                <span
                                  style={{
                                    flexShrink: 0,
                                    width: 14,
                                    height: 14,
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontSize: 10,
                                    color: "#FFFFFF",
                                    background: active ? ACCENT : "transparent",
                                    border: `1px solid ${active ? ACCENT : "#C4CBC9"}`,
                                  }}
                                >
                                  {active ? "✓" : ""}
                                </span>
                                <span
                                  style={{
                                    flex: 1,
                                    minWidth: 0,
                                    fontSize: 12.5,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {b.title || "未命名"}
                                </span>
                                <span style={{ flexShrink: 0, fontSize: 11, color: SOFT }}>
                                  {(b.finishDate || b.startDate || "").slice(5, 10) || ""}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 底部：上行范围/字体选项，下行操作按钮 */}
        <div style={{ padding: "12px 24px 16px", borderTop: `1px solid ${LINE}` }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              flexWrap: "wrap",
              paddingBottom: 12,
            }}
          >
            <span style={{ fontSize: 12, color: SOFT, letterSpacing: ".04em" }}>
              已选 {selected.length} / {books.length} 本
            </span>
            {!isData && (
              <>
            {/* 手写字体开关 */}
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontSize: 12,
                color: "#3D4446",
                cursor: "pointer",
                userSelect: "none",
              }}
              onClick={() => setEmbedFont((v) => !v)}
            >
              <span
                style={{
                  flexShrink: 0,
                  width: 14,
                  height: 14,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 10,
                  color: "#FFFFFF",
                  background: embedFont ? ACCENT : "transparent",
                  border: `1px solid ${embedFont ? ACCENT : "#C4CBC9"}`,
                  transition: "all .12s ease",
                }}
              >
                {embedFont ? "✓" : ""}
              </span>
              内嵌手写字体（约 11MB）
            </label>
            <span
              style={{
                flexShrink: 0,
                position: "relative",
                display: "inline-flex",
              }}
              onMouseEnter={() => setFontTipOpen(true)}
              onMouseLeave={() => setFontTipOpen(false)}
            >
              <span
                style={{
                  width: 13,
                  height: 13,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 9,
                  color: fontTipOpen ? "#FFFFFF" : SOFT,
                  background: fontTipOpen ? ACCENT : "transparent",
                  border: `1px solid ${fontTipOpen ? ACCENT : LINE}`,
                  borderRadius: "50%",
                  cursor: "help",
                  transition: "all .12s ease",
                }}
              >
                ⓘ
              </span>
              {fontTipOpen && (
                <span
                  style={{
                    position: "absolute",
                    bottom: "calc(100% + 8px)",
                    zIndex: 30,
                    width: 320,
                    padding: "10px 12px",
                    fontSize: 11,
                    lineHeight: 1.7,
                    color: "#3D4446",
                    background: "#FFFFFF",
                    border: `1px solid ${LINE}`,
                    boxShadow: "0 8px 24px rgba(37,42,43,.16)",
                    letterSpacing: ".02em",
                  }}
                >
                  <span style={{ display: "block", fontWeight: 700, color: ACCENT, marginBottom: 3 }}>
                    关于手写字体
                  </span>
                  勾选时手写字体（11MB）会内嵌进导出文件：EPUB 在支持自定字体的阅读器（Apple 图书、多看、Calibre
                  等）中生效，微信读书等部分阅读器不支持内嵌字体，属平台限制；HTML 内嵌后任何浏览器打开都是手写效果。不勾选则不打包字体，文件体积更小。
                </span>
              )}
            </span>
            </>
            )}
          </div>
          {/* 底部：取消 + 当前模式的导出按钮 */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={exporting}
              style={{
                fontSize: 12,
                letterSpacing: ".1em",
                color: "#3D4446",
                background: "#FFFFFF",
                border: `1px solid ${LINE}`,
                padding: "8px 18px",
                cursor: exporting ? "default" : "pointer",
              }}
            >
              取消
            </button>
            {isData ? (
              /* 数据备份：按导入模板格式导出（可往返导入，与排版无关） */
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => onExport(selected, embedFont, markers, "excel")}
                  disabled={selected.length === 0 || exporting}
                  style={{
                    fontSize: 12,
                    letterSpacing: ".1em",
                    color: selected.length === 0 || exporting ? "#8A9491" : "#3D4446",
                    background: "#FFFFFF",
                    border: `1px dashed ${selected.length === 0 || exporting ? "#C4CBC9" : "#9FAAA7"}`,
                    padding: "8px 22px",
                    cursor: selected.length === 0 || exporting ? "default" : "pointer",
                  }}
                >
                  {exporting ? "导出中…" : "导出 Excel"}
                </button>
                <button
                  type="button"
                  onClick={() => onExport(selected, embedFont, markers, "json")}
                  disabled={selected.length === 0 || exporting}
                  style={{
                    fontSize: 12,
                    letterSpacing: ".1em",
                    color: selected.length === 0 || exporting ? "#8A9491" : "#3D4446",
                    background: "#FFFFFF",
                    border: `1px dashed ${selected.length === 0 || exporting ? "#C4CBC9" : "#9FAAA7"}`,
                    padding: "8px 22px",
                    cursor: selected.length === 0 || exporting ? "default" : "pointer",
                  }}
                >
                  {exporting ? "导出中…" : "导出 JSON"}
                </button>
              </div>
            ) : (
              /* 阅读文件：装订成可阅读的文件（受内嵌字体开关影响） */
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => onExport(selected, embedFont, markers, "html")}
                  disabled={selected.length === 0 || exporting}
                  style={{
                    fontSize: 12,
                    letterSpacing: ".1em",
                    color: selected.length === 0 || exporting ? "#B9BFBE" : ACCENT,
                    background: "#FFFFFF",
                    border: `1px solid ${selected.length === 0 || exporting ? "#C4CBC9" : ACCENT}`,
                    padding: "8px 22px",
                    cursor: selected.length === 0 || exporting ? "default" : "pointer",
                  }}
                >
                  {exporting ? "导出中…" : "导出 HTML"}
                </button>
                <button
                  type="button"
                  onClick={() => onExport(selected, embedFont, markers, "epub")}
                  disabled={selected.length === 0 || exporting}
                  style={{
                    fontSize: 12,
                    letterSpacing: ".1em",
                    color: "#FFFFFF",
                    background: selected.length === 0 ? "#B9BFBE" : ACCENT,
                    border: "none",
                    padding: "8px 22px",
                    cursor: selected.length === 0 || exporting ? "default" : "pointer",
                  }}
                >
                  {exporting ? "导出中…" : "导出 EPUB"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
