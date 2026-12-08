"use client";

import { useMemo } from "react";
import type { JournalBook, PageSpec } from "@/lib/reading-journal/types";
import { effectiveGlyphChar, effectiveMarkerColor, type MarkerSelection } from "@/lib/reading-journal/markers";
import { InfoHeader, IntroBlock, NoteBlock, ReviewBlock } from "./pages/FlowBlocks";
import { PAGE_H, PAGE_W, PaperPage } from "./pages/shared";
import { SimplePager } from "./SimplePager";
import type { FlipMode, PagerController } from "./pager";

/**
 * 翻页笔记本核心：React 渲染整本手账（所有书连续装订）的全部页面，
 * 交给 SimplePager 实现三种翻页效果（book=3D 翻叶 / slide=滑动 / cover=覆盖）。
 * 每张纸张页按 PageSpec.items 流式装填内容块（手写笔记排版形式），
 * 页面所属书籍由 spec.bookId 从 bookMap 取——一本排完即接下一本。
 *
 * 硬约束：页面子树用 useMemo 固定元素引用（翻叶会二次渲染同一元素），
 * 且本组件由父级以 key={pagesHash+mode} 挂载，数据/页数/模式变化即整体重建。
 */
export function NotebookSpread({
  bookMap,
  pages,
  portrait,
  mode = "book",
  markers,
  /** 挂载后直接定位到的 anchor id（已带 bookId 前缀），并对其内容块做短暂高亮 */
  initialSpecId,
  onFlipEvent,
  onReady,
}: {
  bookMap: Record<string, JournalBook>;
  pages: PageSpec[];
  /** 单页模式（移动端） */
  portrait: boolean;
  /** 翻页效果：book=3D 翻叶 / slide=左右滑动 / cover=覆盖 */
  mode?: FlipMode;
  /** 书摘/想法标识样式（应用级配置，笔记本渲染与导出共用） */
  markers: MarkerSelection;
  initialSpecId?: string;
  /** 翻页事件回调（data: 当前页索引，0 基） */
  onFlipEvent?: (pageIndex: number) => void;
  /** 初始化完成，交出翻页控制器 */
  onReady?: (flip: PagerController | null) => void;
}) {
  /** 各书书摘总数量（含仅有想法的条目），展示在 NOTES 分节标题旁 */
  const noteCounts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const [id, b] of Object.entries(bookMap)) {
      m[id] = b.notes.filter((n) => n.quoteContent.trim() || n.thoughtContent.trim()).length;
    }
    return m;
  }, [bookMap]);

  // 页面元素保持引用稳定：React 首次渲染生成节点，此后不再 diff 该子树
  const pageChildren = useMemo(
    () =>
      pages.map((spec, index) => {
        return (
          <PaperPage key={spec.id} pageNumber={index + 1} totalPages={pages.length}>
            <div style={{ padding: "52px 50px 0" }}>
              {spec.items.map((item, i) => {
                const anchor = spec.anchors[i];
                const highlight = anchor === initialSpecId;
                // 同页可能混排多本书，按块的 bookId 取书
                const pageBook = item.bookId ? bookMap[item.bookId] : undefined;
                const block = (() => {
                  switch (item.type) {
                    case "info":
                      return pageBook ? <InfoHeader book={pageBook} divider={item.bookDivider} /> : null;
                    case "intro":
                      return (
                        <IntroBlock
                          text={item.text ?? ""}
                          chunkIndex={item.chunkIndex ?? 0}
                          sectionStart={item.sectionStart}
                          pageBreakBefore={item.pageBreakBefore}
                          highlight={highlight}
                        />
                      );
                    case "note": {
                      const note = pageBook?.notes.find((n) => n.id === item.noteId);
                      if (!pageBook || !note) return null;
                      return (
                        <NoteBlock
                          text={item.text ?? ""}
                          quoteFirst={item.quoteFirst}
                          quoteLast={item.quoteLast}
                          thought={item.thought}
                          thoughtFirst={item.thoughtFirst}
                          pageBreakBefore={item.pageBreakBefore}
                          pageNumber={note.pageNumber}
                          sectionStart={item.sectionStart}
                          noteCount={noteCounts[item.bookId!] ?? 0}
                          highlight={highlight}
                          quoteMarker={markers.quote}
                          quoteGlyphChar={effectiveGlyphChar(markers, "quote")}
                          quoteMarkerColor={effectiveMarkerColor(markers, "quote")}
                          thoughtMarker={markers.thought}
                          thoughtGlyphChar={effectiveGlyphChar(markers, "thought")}
                          thoughtMarkerColor={effectiveMarkerColor(markers, "thought")}
                        />
                      );
                    }
                    case "review":
                      return (
                        <ReviewBlock
                          text={item.text ?? ""}
                          chunkIndex={item.chunkIndex ?? 0}
                          last={item.last}
                          sectionStart={item.sectionStart}
                          pageBreakBefore={item.pageBreakBefore}
                          highlight={highlight}
                        />
                      );
                  }
                })();
                // 块间距与分页估算的 PARA_GAP 一致
                return (
                  <div key={anchor} style={i === 0 ? undefined : { marginTop: 24 }}>
                    {block}
                  </div>
                );
              })}
            </div>
          </PaperPage>
        );
      }),
    [bookMap, pages, noteCounts, initialSpecId, markers],
  );

  return (
    <div
      style={{
        width: portrait ? PAGE_W : PAGE_W * 2,
        height: PAGE_H,
        position: "relative",
        overflow: "hidden",
        boxShadow: "0 24px 56px rgba(37,42,43,.14), 0 4px 14px rgba(37,42,43,.07)",
      }}
    >
      {pages.length > 0 && (
        <SimplePager
          pageEls={pageChildren}
          portrait={portrait}
          mode={mode}
          onFlipEvent={onFlipEvent}
          onReady={onReady}
        />
      )}
      {/* 书脊阴影：翻书模式双页下的中缝投影，增强实体装订感（滑动/覆盖会整页平移，不加） */}
      {!portrait && mode === "book" && pages.length > 1 && (
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: "50%",
            width: 60,
            transform: "translateX(-50%)",
            pointerEvents: "none",
            zIndex: 6,
            background:
              "linear-gradient(to right, rgba(37,42,43,0) 0%, rgba(37,42,43,.06) 42%, rgba(37,42,43,.1) 50%, rgba(37,42,43,.06) 58%, rgba(37,42,43,0) 100%)",
          }}
        />
      )}
    </div>
  );
}
