"use client";

import { useEffect, useMemo, useRef } from "react";
import { PageFlip } from "page-flip";
import type { JournalBook, PageSpec } from "@/lib/reading-journal/types";
import { InfoHeader, IntroBlock, NoteBlock, ReviewBlock } from "./pages/FlowBlocks";
import { PAGE_H, PAGE_W, PaperPage } from "./pages/shared";

/**
 * 翻页笔记本核心：React 渲染整本手账（所有书连续装订）的全部页面为容器子元素，
 * useEffect 中用 page-flip（StPageFlip）接管并实现真实翻页。
 * 每张纸张页按 PageSpec.items 流式装填内容块（手写笔记排版形式），
 * 页面所属书籍由 spec.bookId 从 bookMap 取——一本排完即接下一本。
 *
 * 硬约束：page-flip 会把页面节点重新包进自己的 DOM 结构，React 的增量
 * 协调不能再触碰这些节点——因此页面子树用 useMemo 固定元素引用，
 * 且本组件由父级以 key={pagesHash} 挂载，数据/页数变化即整体重建。
 */
export function NotebookSpread({
  bookMap,
  pages,
  portrait,
  /** 挂载后直接定位到的 anchor id（已带 bookId 前缀），并对其内容块做短暂高亮 */
  initialSpecId,
  onFlipEvent,
  onReady,
}: {
  bookMap: Record<string, JournalBook>;
  pages: PageSpec[];
  /** 单页模式（移动端） */
  portrait: boolean;
  initialSpecId?: string;
  /** 翻页事件回调（data: 当前页索引，0 基） */
  onFlipEvent?: (pageIndex: number) => void;
  /** 初始化完成，交出 PageFlip 实例供 flipNext/turnToPage 等调用 */
  onReady?: (flip: PageFlip | null) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<PageFlip | null>(null);
  const onFlipEventRef = useRef(onFlipEvent);
  onFlipEventRef.current = onFlipEvent;
  const flipEnabled = pages.length > 1;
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
    [bookMap, pages, noteCounts, initialSpecId],
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !flipEnabled) return;
    // 先记录页面节点：destroy 会连包裹节点一起移除，需还原回容器，
    // 否则 React StrictMode 的二次挂载将找不到 .rj-page
    const items = Array.from(el.querySelectorAll(".rj-page"));
    if (!items.length) return;
    let pf: PageFlip | null = null;
    try {
      pf = new PageFlip(el, {
        width: PAGE_W,
        height: PAGE_H,
        size: "fixed",
        usePortrait: portrait,
        drawShadow: true,
        flippingTime: 850,
        maxLoadedPages: 8,
        swipeDistance: 25,
        showCover: false,
        mobileScrollSupport: true,
      });
      pf.loadFromHTML(el.querySelectorAll(".rj-page"));
      flipRef.current = pf;
      onReady?.(pf);
      const handleFlip = (e: { data: number }) => onFlipEventRef.current?.(e.data);
      pf.on("flip", handleFlip);
      return () => {
        try {
          pf?.off("flip", handleFlip);
        } catch {
          // 忽略
        }
        // page-flip 的 destroy() 会执行 block.remove() 把容器节点整个从 DOM 摘掉，
        // 必须插回原位，否则 React StrictMode 二次挂载将作用在游离节点上
        const parent = el.parentElement;
        const next = el.nextSibling;
        try {
          pf?.destroy();
        } catch {
          // 页面结构可能已被改动，忽略
        }
        if (parent) parent.insertBefore(el, next);
        items.forEach((item) => el.appendChild(item));
        flipRef.current = null;
        onReady?.(null);
      };
    } catch (err) {
      console.error("[NotebookSpread] page-flip 初始化失败", err);
      onReady?.(null);
    }
    // 仅挂载时初始化一次；数据变化由父级 key 重建触发
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      <div
        ref={containerRef}
        className="rj-flip-block"
        style={{ width: portrait ? PAGE_W : PAGE_W * 2, height: PAGE_H, position: "relative" }}
      >
        {pageChildren}
      </div>
      {/* 书脊阴影：双页模式下中缝投影，增强实体装订感 */}
      {!portrait && flipEnabled && (
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: "50%",
            width: 60,
            transform: "translateX(-50%)",
            pointerEvents: "none",
            background:
              "linear-gradient(to right, rgba(37,42,43,0) 0%, rgba(37,42,43,.06) 42%, rgba(37,42,43,.1) 50%, rgba(37,42,43,.06) 58%, rgba(37,42,43,0) 100%)",
          }}
        />
      )}
    </div>
  );
}
