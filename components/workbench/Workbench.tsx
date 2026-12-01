"use client";

import { useEffect, useRef, useState } from "react";
import {
  useJournalStore,
  usePeriod,
  useViewDoc,
} from "@/store/useJournalStore";
import { PALETTES } from "@/lib/palettes";
import { Poster } from "@/components/poster/Poster";
import { exportPosterPng } from "@/lib/export";
import { EditorPanel } from "@/components/editor/EditorPanel";
import { TopBar } from "./TopBar";
import { PreviewStage } from "./PreviewStage";

export function Workbench() {
  const [mounted, setMounted] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const doc = useViewDoc();
  const period = usePeriod();
  const design = useJournalStore((s) => s.design);
  const setDesign = useJournalStore((s) => s.setDesign);
  const markSaved = useJournalStore((s) => s.markSaved);
  const resetDoc = useJournalStore((s) => s.resetDoc);
  const palette = PALETTES[design.palette];

  useEffect(() => {
    void useJournalStore.persist.rehydrate();
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function handleExport() {
    if (!exportRef.current || exporting) return;
    setExporting(true);
    try {
      await exportPosterPng(
        exportRef.current,
        `MONTHLY-JOURNAL-${period.fileSlug}.png`,
      );
      setToast("高清海报已导出 1242 × 1660 px");
    } catch (error) {
      console.error(error);
      setToast("导出失败，请稍后再试");
    } finally {
      setExporting(false);
    }
  }

  function handleSave() {
    markSaved();
    setToast("已保存到本地浏览器");
  }

  function handleReset() {
    if (!window.confirm("恢复示例内容并重置海报样式？当前编辑会被替换。")) return;
    resetDoc();
    setDesign({ template: "edition", palette: "ivory", layout: "a" });
    setToast("已恢复示例模板");
  }

  if (!mounted) {
    return (
      <div className="flex h-dvh items-center justify-center bg-[#F5F3EE]">
        <div className="text-center">
          <div className="font-serif text-[22px] tracking-[0.22em] text-[#252525]">
            MONTHLY JOURNAL
          </div>
          <div className="u-label mt-4">正在打开本期…</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#F5F3EE]">
      <TopBar
        exporting={exporting}
        onExport={() => void handleExport()}
        onSave={handleSave}
        onReset={handleReset}
      />

      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:grid lg:grid-cols-[minmax(360px,400px)_minmax(0,1fr)] lg:overflow-hidden">
        <section className="order-2 border-t border-[#DDD7CB] lg:order-1 lg:min-h-0 lg:border-t-0 lg:border-r">
          <EditorPanel />
        </section>
        <section className="order-1 h-[58vh] min-h-[380px] shrink-0 lg:order-2 lg:h-auto lg:min-h-0">
          <PreviewStage />
        </section>
      </main>

      {/* Full-resolution offscreen poster used for PNG export */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: 1242,
          height: 1660,
          overflow: "hidden",
          opacity: 0,
          pointerEvents: "none",
          zIndex: -1,
        }}
      >
        <div ref={exportRef} style={{ width: 1242, height: 1660 }}>
          <Poster doc={doc} design={design} palette={palette} period={period} />
        </div>
      </div>

      {toast ? (
        <div className="pointer-events-none fixed bottom-7 left-1/2 z-50 -translate-x-1/2 border border-[#3B3730] bg-[#252525] px-5 py-2.5 text-[10.5px] tracking-[0.12em] text-[#F5F3EE] shadow-lg">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
