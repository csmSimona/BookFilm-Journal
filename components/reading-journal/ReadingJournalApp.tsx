"use client";

import type { CSSProperties } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useReadingJournalStore } from "@/store/useReadingJournalStore";
import { useJournalStore } from "@/store/useJournalStore";
import { paginateAllBooks } from "@/lib/reading-journal/paginate";
import { mergeBooks, orderBooks, type TocOrder } from "@/lib/reading-journal/merge";
import { downloadEpub } from "@/lib/reading-journal/export-epub";
import { downloadJournalHtml } from "@/lib/reading-journal/export-html";
import { downloadBooksExcel, downloadBooksJson } from "@/lib/reading-journal/export-data";
import { normalizeMarkers, type MarkerSelection } from "@/lib/reading-journal/markers";
import { ExportDialog } from "./ExportDialog";
import { MarkerPanel } from "./MarkerPanel";
import { FontPanel, fontOption, type FontChoice } from "./FontPanel";
import { findPageBySpecId } from "@/lib/reading-journal/types";
import { NotebookSpread } from "./NotebookSpread";
import { FLIP_MODE_LABEL, type FlipMode, type PagerController } from "./pager";
import { TocDrawer } from "./TocDrawer";
import { ImportDialog } from "./ImportDialog";
import { SearchPanel } from "./SearchPanel";
import { ACCENT, LINE, PAGE_H, PAGE_W, SHELL_BG, SOFT } from "./pages/shared";

/**
 * 数字阅读手账壳层：顶部工具栏 + 左侧目录 + 中间笔记本。
 * 数据 = 书影音月度记录（书籍级字段，书名对照，冲突以月度记录为准）
 *        × 阅读手账导入数据（书摘以此为准）集成展示。
 * 手账是一整本连续装订的书：一本书排完即接下一本（翻过末页就是下一本的扉页），
 * 左侧目录点击直接翻到对应书籍的开头页；顶部书名/年份随当前页所属书籍联动。
 * 视觉：现代 Editorial —— 中性色基底，强调色（墨绿）只用于按钮与选中态。
 */
export function ReadingJournalApp() {
  const importedBooks = useReadingJournalStore((s) => s.books);
  const hydrated = useReadingJournalStore((s) => s.hydrated);
  const currentBookId = useReadingJournalStore((s) => s.currentBookId);
  const progress = useReadingJournalStore((s) => s.progress);
  const hydrate = useReadingJournalStore((s) => s.hydrate);
  const loadSample = useReadingJournalStore((s) => s.loadSample);
  const setCurrentBook = useReadingJournalStore((s) => s.setCurrentBook);
  const setProgress = useReadingJournalStore((s) => s.setProgress);
  const clearAll = useReadingJournalStore((s) => s.clearAll);

  // ── 数据集成：月度记录书籍 × 手账导入书籍 ──
  const docs = useJournalStore((s) => s.docs);
  const singleMetas = useJournalStore((s) => s.singleMetas);
  const books = useMemo(() => mergeBooks(importedBooks, docs, singleMetas), [importedBooks, docs, singleMetas]);

  // ── 展示顺序（旧→新 / 新→旧，localStorage 持久化）：目录与正文装订共用 ──
  const [bookOrder, setBookOrder] = useState<TocOrder>(() => {
    if (typeof window === "undefined") return "asc";
    try {
      return window.localStorage.getItem("rj-toc-order") === "desc" ? "desc" : "asc";
    } catch {
      return "asc";
    }
  });
  const changeBookOrder = useCallback((next: TocOrder) => {
    setBookOrder(next);
    try {
      window.localStorage.setItem("rj-toc-order", next);
    } catch {
      /* 存储不可用时静默 */
    }
  }, []);
  const orderedBooks = useMemo(() => orderBooks(books, bookOrder), [books, bookOrder]);

  /** 导出进行中（下载封面/字体/打包较慢，防重复点击） */
  const [exporting, setExporting] = useState(false);
  /** 导出范围选择弹层 */
  const [exportOpen, setExportOpen] = useState(false);
  /** 导出弹层模式：journal 手账文件（EPUB/HTML）· data 模板数据（Excel/JSON） */
  const [exportVariant, setExportVariant] = useState<"journal" | "data">("journal");
  const handleExport = useCallback(
    async (
      selected: typeof books,
      embedFont = true,
      markers?: MarkerSelection,
      format: "epub" | "html" | "excel" | "json" = "epub",
    ) => {
      if (exporting || selected.length === 0) return;
      setExporting(true);
      try {
        if (format === "html") {
          await downloadJournalHtml(selected, { embedFont, markers, order: bookOrder });
        } else if (format === "excel") {
          downloadBooksExcel(selected);
        } else if (format === "json") {
          downloadBooksJson(selected);
        } else {
          await downloadEpub(selected, { embedFont, markers });
        }
        setExportOpen(false);
      } catch (err) {
        console.error("导出失败", err);
        window.alert("导出失败，请重试");
      } finally {
        setExporting(false);
      }
    },
    [exporting, bookOrder],
  );

  const [tocOpen, setTocOpen] = useState(true);
  const [importOpen, setImportOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  /** 搜索跳转目标：全局 specId（`bookId:anchor`）+ 递增 nonce（作为 NotebookSpread key 的一部分强制重挂载定位） */
  const [jump, setJump] = useState<{ specId: string; nonce: number } | null>(null);
  const jumpNonceRef = useRef(0);
  const [portrait, setPortrait] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [fit, setFit] = useState({ w: 1100, h: 760 });
  /** 翻页效果模式（localStorage 持久化） */
  const [flipMode, setFlipMode] = useState<FlipMode>("book");
  const flipRef = useRef<PagerController | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  /** 书摘/想法标识样式（应用级配置：笔记本渲染、配置面板与 EPUB 导出共用；localStorage 持久化） */
  const [markers, setMarkers] = useState<MarkerSelection>(() => {
    if (typeof window === "undefined") return normalizeMarkers(null);
    try {
      return normalizeMarkers(JSON.parse(localStorage.getItem("rj-export-markers") ?? "null"));
    } catch {
      return normalizeMarkers(null);
    }
  });
  const [markerPanelOpen, setMarkerPanelOpen] = useState(false);

  // 标识样式变更时持久化
  useEffect(() => {
    try {
      localStorage.setItem("rj-export-markers", JSON.stringify(markers));
    } catch {
      /* 存储不可用时静默 */
    }
  }, [markers]);

  // ── 水合；首次空库载入示例（meta 标记防重复）──
  useEffect(() => {
    void hydrate();
    // 月度记录 store 是 skipHydration 的持久化 store，主工作台之外的路由
    // 需自行触发水合，否则 .laketable 导入的月度数据不会参与合并
    void useJournalStore.persist.rehydrate();
  }, [hydrate]);

  // ── 移动端单页模式 ──
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 860px)");
    const apply = () => {
      setPortrait(mq.matches);
      if (mq.matches) setTocOpen(false); // 移动端默认收起目录，把空间留给笔记本
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  // ── 翻页效果偏好恢复 ──
  useEffect(() => {
    const saved = window.localStorage.getItem("rj-flip-mode");
    if (saved === "slide" || saved === "cover" || saved === "book") setFlipMode(saved);
  }, []);
  const changeFlipMode = useCallback((m: FlipMode) => {
    setFlipMode(m);
    window.localStorage.setItem("rj-flip-mode", m);
  }, []);

  // ── 正文字体偏好（手写体 / 系统字体，localStorage 持久化） ──
  const [fontChoice, setFontChoice] = useState<FontChoice>("hand");
  const [fontPanelOpen, setFontPanelOpen] = useState(false);
  useEffect(() => {
    const saved = window.localStorage.getItem("rj-font-choice");
    if (saved) setFontChoice(fontOption(saved).id);
  }, []);
  const changeFont = useCallback((id: FontChoice) => {
    setFontChoice(id);
    window.localStorage.setItem("rj-font-choice", id);
  }, []);

  // ── 整本手账连续装订：所有书页面串联 + 每本书起始页（顺序跟随展示排序）──
  const { pages: allPages, bookStartPage, bookPageCounts } = useMemo(
    () => paginateAllBooks(orderedBooks),
    [orderedBooks],
  );
  const bookMap = useMemo(() => Object.fromEntries(orderedBooks.map((b) => [b.id, b])), [orderedBooks]);
  /** 全局页 → 所属书籍 id（空白装订页沿用前一本书） */
  const pageBookIds = useMemo(() => allPages.map((p) => p.bookId ?? null), [allPages]);
  const pagesHash = useMemo(() => allPages.map((p) => p.id).join(","), [allPages]);

  // ── 自适应缩放：笔记本整体按容器缩放 ──
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => setFit({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [tocOpen]);

  // 当前页所属书籍：目录高亮 / 顶部书名 / 进度记录都以它为准（翻页跨书时自动联动）
  const pageIdx = Math.min(currentPage, Math.max(0, allPages.length - 1));
  const activeBookId = pageBookIds[pageIdx] ?? currentBookId ?? orderedBooks[0]?.id ?? null;
  const book = activeBookId ? bookMap[activeBookId] ?? null : null;

  const handleFlipEvent = useCallback(
    (pageIndex: number) => {
      setCurrentPage(pageIndex);
      const bid = pageBookIds[Math.min(pageIndex, pageBookIds.length - 1)];
      if (bid) {
        setCurrentBook(bid);
        // 进度按书内页码记录（书前插入空白装订页不影响还原）
        setProgress(bid, pageIndex - (bookStartPage[bid] ?? 0));
      }
    },
    [pageBookIds, bookStartPage, setCurrentBook, setProgress],
  );

  const handleReady = useCallback(
    (flip: PagerController | null) => {
      flipRef.current = flip;
      if (flip && allPages.length > 0) {
        // 搜索跳转优先于阅读进度（全局 anchor id 反查所在页）
        const specIdx = jump?.specId ? findPageBySpecId(allPages, jump.specId) : -1;
        let target = specIdx;
        if (target < 0) {
          // 挂载期 currentPage 仍为 0，须以 store 还原的 lastBookId（currentBookId）为准
          const bid = currentBookId ?? activeBookId ?? orderedBooks[0]?.id ?? null;
          const start = bid ? bookStartPage[bid] ?? 0 : 0;
          const count = bid ? bookPageCounts[bid] ?? 1 : 1;
          const saved = bid ? progress[bid] ?? 0 : 0;
          target = start + Math.min(saved, count - 1);
        }
        setCurrentPage(target);
        if (target > 0) setTimeout(() => flip.turnToPage(target), 60);
      } else {
        setCurrentPage(0);
      }
    },
    // pages 变化（数据重建）后重新恢复进度；jump 变化触发定位
    [allPages, bookStartPage, bookPageCounts, orderedBooks, activeBookId, currentBookId, progress, jump?.specId],
  );

  /** 目录点击：翻到该书第一页（新书总是从扉页开始） */
  const selectBook = useCallback(
    (id: string) => {
      const start = bookStartPage[id];
      if (start == null) return;
      setCurrentBook(id);
      if (flipRef.current && allPages.length > 1) {
        setCurrentPage(start);
        setTimeout(() => flipRef.current?.turnToPage(start), 30);
      } else {
        // page-flip 未接管（单页等）：通过重挂载定位
        setCurrentPage(start);
        jumpNonceRef.current += 1;
        setJump({ specId: `${id}:info`, nonce: jumpNonceRef.current });
      }
    },
    [bookStartPage, allPages.length, setCurrentBook],
  );

  const handleSearchJump = useCallback(
    (bookId: string, specId: string) => {
      setSearchOpen(false);
      setCurrentBook(bookId);
      jumpNonceRef.current += 1;
      setJump({ specId: `${bookId}:${specId}`, nonce: jumpNonceRef.current });
    },
    [setCurrentBook],
  );

  // ── 键盘翻页 ──
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") flipRef.current?.flipNext();
      if (e.key === "ArrowLeft") flipRef.current?.flipPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const goPrev = useCallback(() => flipRef.current?.flipPrev(), []);
  const goNext = useCallback(() => flipRef.current?.flipNext(), []);

  const spreadW = portrait ? PAGE_W : PAGE_W * 2;
  const scale = Math.min(1, (fit.w - 48) / spreadW, (fit.h - 40) / PAGE_H);
  const yearLabel = book ? ((book.finishDate || book.startDate).slice(0, 4) || "未分类") : "";
  const total = allPages.length;
  const canPrev = total > 1 && currentPage > 0;
  const canNext = total > 1 && (portrait ? currentPage < total - 1 : currentPage < total - 2);

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: SHELL_BG, color: "#252A2B" }}>
      {/* 顶部工具栏（移动端精简） */}
      <header
        style={{
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          gap: portrait ? 8 : 18,
          padding: portrait ? "10px 12px" : "13px 22px",
          borderBottom: `1px solid ${LINE}`,
          background: "#FFFFFF",
        }}
      >
        <Link
          href="/workbench"
          style={{ fontSize: 11, letterSpacing: ".1em", color: SOFT, textDecoration: "none", flexShrink: 0 }}
        >
          ←{portrait ? "" : " 返回工作台"}
        </Link>
        {!portrait && <div style={{ width: 1, height: 16, background: LINE }} />}
        <div style={{ flexShrink: 0 }}>
          <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: ".14em" }}>阅读手账</span>
          {!portrait && (
            <span
              style={{
                marginLeft: 8,
                fontSize: 9,
                letterSpacing: ".22em",
                color: ACCENT,
                fontFamily: "var(--font-inter), sans-serif",
              }}
            >
              READING JOURNAL
            </span>
          )}
        </div>
        {book && (
          <div style={{ minWidth: 0, flex: 1, display: "flex", alignItems: "baseline", gap: 10, justifyContent: "center" }}>
            <span
              style={{
                fontSize: 12,
                color: "#3D4446",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                display: portrait ? "none" : undefined,
              }}
            >
              {book.title}
            </span>
            <span
              style={{
                fontSize: 10,
                color: SOFT,
                letterSpacing: ".1em",
                flexShrink: 0,
                display: portrait ? "none" : undefined,
              }}
            >
              {yearLabel}
            </span>
          </div>
        )}
        {/* 翻页效果切换：翻书 / 滑动 / 覆盖 */}
        <div
          style={{
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            border: `1px solid ${LINE}`,
            background: "#FFFFFF",
          }}
        >
          {(["book", "slide", "cover"] as FlipMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => changeFlipMode(m)}
              style={{
                fontSize: 11,
                letterSpacing: ".06em",
                padding: portrait ? "5px 8px" : "5px 12px",
                cursor: "pointer",
                border: "none",
                borderRight: m === "book" ? `1px solid ${LINE}` : undefined,
                color: flipMode === m ? "#FFFFFF" : SOFT,
                background: flipMode === m ? ACCENT : "transparent",
                transition: "all .12s ease",
              }}
            >
              {FLIP_MODE_LABEL[m]}
            </button>
          ))}
        </div>
        {/* 正文字体切换（弹出面板：手写体 / 系统字体） */}
        <div style={{ flexShrink: 0, position: "relative" }}>
          <ToolbarButton
            label={portrait ? "字体" : `字体 · ${fontOption(fontChoice).label}`}
            onClick={() => setFontPanelOpen((v) => !v)}
            active={fontPanelOpen}
          />
          <FontPanel open={fontPanelOpen} value={fontChoice} onChange={changeFont} onClose={() => setFontPanelOpen(false)} />
        </div>
        {/* 书摘/想法标识样式配置（弹出面板，笔记本与导出共用） */}
        <div style={{ flexShrink: 0, position: "relative" }}>
          <ToolbarButton
            label={portrait ? "标识" : "标识样式"}
            onClick={() => setMarkerPanelOpen((v) => !v)}
            active={markerPanelOpen}
          />
          <MarkerPanel
            open={markerPanelOpen}
            markers={markers}
            onChange={setMarkers}
            onClose={() => setMarkerPanelOpen(false)}
          />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
          <ToolbarButton label={portrait ? "⌕" : "搜索"} onClick={() => setSearchOpen(true)} active={searchOpen} />
          <ToolbarButton label={portrait ? "导入" : "导入数据"} onClick={() => setImportOpen(true)} />
          <ToolbarButton
            label={exporting ? "导出中…" : portrait ? "手账" : "导出手账"}
            onClick={() => {
              setExportVariant("journal");
              setExportOpen(true);
            }}
          />
          <ToolbarButton
            label={portrait ? "数据" : "导出数据"}
            onClick={() => {
              setExportVariant("data");
              setExportOpen(true);
            }}
          />
          <ToolbarButton label={portrait ? "目录" : "目录"} onClick={() => setTocOpen((v) => !v)} active={tocOpen} />
          <ToolbarButton
            label={portrait ? "清空" : "清除数据"}
            danger
            onClick={() => {
              if (window.confirm("确定清除阅读手账的全部数据吗？\n\n将删除所有导入的书籍、书摘与想法、阅读进度，且不可恢复。月度记录不受影响。")) {
                void clearAll();
              }
            }}
          />
        </div>
      </header>

      <div style={{ flex: 1, minHeight: 0, display: "flex", position: "relative" }}>
        {/* 左侧目录栏（移动端为覆盖层） */}
        {tocOpen && (
          <aside
            style={{
              flexShrink: 0,
              width: 232,
              borderRight: `1px solid ${LINE}`,
              background: "#FFFFFF",
              overflow: "hidden",
              position: portrait ? "absolute" : "relative",
              left: 0,
              top: 0,
              bottom: 0,
              zIndex: 20,
              boxShadow: portrait ? "6px 0 20px rgba(37,42,43,.08)" : undefined,
            }}
          >
            <TocDrawer
              books={books}
              currentBookId={activeBookId}
              order={bookOrder}
              onOrderChange={changeBookOrder}
              onSelect={selectBook}
            />
          </aside>
        )}

        {/* 中间笔记本区域 */}
        <main ref={stageRef} style={{ flex: 1, minWidth: 0, position: "relative", overflow: "hidden" }}>
          {hydrated && !book && (
            <EmptyState onLoadSample={() => void loadSample()} onImport={() => setImportOpen(true)} />
          )}
          {book && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 16,
                paddingBottom: 10,
              }}
            >
              <div
                style={
                  {
                    height: PAGE_H * scale,
                    display: "flex",
                    alignItems: "center",
                    // 正文字体注入：所有页面组件的 HAND 均引用该变量，切换即时生效
                    "--rj-body-font": fontOption(fontChoice).stack,
                  } as CSSProperties
                }
              >
                <div style={{ transform: `scale(${scale})`, transformOrigin: "center", flexShrink: 0 }}>
                  <NotebookSpread
                    key={`${portrait}:${pagesHash}:${flipMode}:${jump?.nonce ?? 0}:${markers.quote}:${markers.thought}:${markers.glyphQuote ?? ""}:${markers.glyphThought ?? ""}:${markers.quoteColor ?? ""}:${markers.thoughtColor ?? ""}`}
                    bookMap={bookMap}
                    pages={allPages}
                    portrait={portrait}
                    mode={flipMode}
                    markers={markers}
                    initialSpecId={jump?.specId}
                    onFlipEvent={handleFlipEvent}
                    onReady={handleReady}
                  />
                </div>
              </div>
              {/* 底部：上一页 / 下一页辅助按钮 */}
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <NavButton label="‹ 上一页" onClick={goPrev} disabled={!canPrev} />
                <NavButton label="下一页 ›" onClick={goNext} disabled={!canNext} />
              </div>
            </div>
          )}
        </main>
      </div>

      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} />
      <ExportDialog
        open={exportOpen}
        books={orderedBooks}
        exporting={exporting}
        markers={markers}
        variant={exportVariant}
        onClose={() => setExportOpen(false)}
        onExport={(selected, embedFont, fmtMarkers, format) => void handleExport(selected, embedFont, fmtMarkers ?? markers, format)}
      />
      <SearchPanel open={searchOpen} books={books} onClose={() => setSearchOpen(false)} onJump={handleSearchJump} />
    </div>
  );
}

/** 工具栏文字按钮：选中态使用强调色；danger 态为警示红（清除数据等破坏性操作入口） */
function ToolbarButton({
  label,
  onClick,
  active,
  danger,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        fontSize: 11,
        letterSpacing: ".1em",
        color: danger ? "#B0553E" : active ? ACCENT : SOFT,
        background: active ? "rgba(62,95,85,.08)" : "transparent",
        border: "none",
        cursor: "pointer",
        padding: "6px 10px",
        borderRadius: 2,
      }}
    >
      {label}
    </button>
  );
}

/** 上一页 / 下一页辅助按钮 */
function NavButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        fontSize: 11,
        letterSpacing: ".08em",
        color: disabled ? "#B9BFBE" : "#3D4446",
        background: "#FFFFFF",
        border: `1px solid ${LINE}`,
        borderRadius: 2,
        padding: "6px 14px",
        cursor: disabled ? "default" : "pointer",
      }}
    >
      {label}
    </button>
  );
}

/** 空状态：无任何书籍时 */
function EmptyState({ onLoadSample, onImport }: { onLoadSample: () => void; onImport: () => void }) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 20,
        textAlign: "center",
      }}
    >
      <div style={{ fontFamily: "var(--font-playfair), serif", fontSize: 36, color: "#D5D9D7" }}>R J</div>
      <div style={{ fontSize: 16, letterSpacing: ".12em", color: "#3D4446" }}>这本手账还是空白的</div>
      <div style={{ fontSize: 12, color: SOFT, letterSpacing: ".06em", maxWidth: 340, lineHeight: 2 }}>
        通过 Excel 或 JSON 导入你的读书笔记，
        <br />
        或先载入示例数据体验翻页手账。
      </div>
      <div style={{ display: "flex", gap: 12, marginTop: 6 }}>
        <button
          type="button"
          onClick={onImport}
          style={{
            padding: "9px 22px",
            fontSize: 12,
            letterSpacing: ".14em",
            color: "#FFFFFF",
            background: ACCENT,
            border: "none",
            borderRadius: 2,
            cursor: "pointer",
          }}
        >
          导入数据
        </button>
        <button
          type="button"
          onClick={onLoadSample}
          style={{
            padding: "9px 22px",
            fontSize: 12,
            letterSpacing: ".14em",
            color: "#3D4446",
            background: "none",
            border: `1px solid ${LINE}`,
            borderRadius: 2,
            cursor: "pointer",
          }}
        >
          载入示例数据
        </button>
      </div>
    </div>
  );
}
