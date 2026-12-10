"use client";

import { useEffect, useRef, useState } from "react";
import {
  useJournalStore,
  useActivePalette,
  usePeriod,
  useSinglePalette,
  useSingleWork,
  useViewDoc,
  useWorkSerial,
} from "@/store/useJournalStore";
import { Poster } from "@/components/poster/Poster";
import { SinglePoster } from "@/components/poster/single/SinglePoster";
import { singlePosterHeight, ticketBodyWidth } from "@/components/poster/single/shared";
import { exportPosterPng } from "@/lib/export";
import { EditorPanel } from "@/components/editor/EditorPanel";
import { AnnualEditor } from "@/components/editor/AnnualEditor";
import { ImportPanel } from "@/components/editor/ImportPanel";
import { SingleEditor } from "./SingleEditor";
import { SingleStage } from "./SingleStage";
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
  const mode = useJournalStore((s) => s.mode);
  const setMode = useJournalStore((s) => s.setMode);
  const palette = useActivePalette();
  const single = useSingleWork();
  const singleMetas = useJournalStore((s) => s.singleMetas);
  const singleCategory = useJournalStore((s) => s.singleCategory);
  const singlePalette = useSinglePalette();
  // 票根模板评论过长时画布自动加高，导出节点尺寸与预览保持一致
  const singleMeta = single ? singleMetas[single.work.id] : undefined;
  const serial = useWorkSerial(single?.work.id);
  // 仅票根导出透明 PNG；横向完整海报与仅票根模式都按实际内容宽度导出
  const ticketOnlyMode = mode === "single" && Boolean(singleMeta?.ticketOnly);
  const activeSingleTemplate =
    singleMeta?.template ?? (singleCategory === "books" ? "book_ticket" : "film_ticket");
  const horizontalPoster =
    mode === "single" &&
    (activeSingleTemplate === "book_ticket" || activeSingleTemplate === "film_ticket") &&
    singleMeta?.ticketVariant === "horizontal";
  const exportW = horizontalPoster
    ? "fit-content"
    : ticketOnlyMode
      ? ticketBodyWidth(singleMeta ?? {})
      : 1242;
  const exportH =
    mode === "single" && single
      ? singlePosterHeight(activeSingleTemplate, single.work, singleMeta ?? {}, serial)
      : 1660;

  // Auto-switch template when entering/exiting annual mode so the preview
  // never renders a monthly template under annual mode (or vice versa).
  useEffect(() => {
    const isAnnualTemplate =
      design.template === "annual_review" ||
      design.template === "reading_year" ||
      design.template === "watching_year";
    if (mode === "annual" && !isAnnualTemplate) {
      setDesign({ template: "annual_review", layout: "a" });
    } else if (mode === "monthly" && isAnnualTemplate) {
      setDesign({ template: "edition", layout: "a" });
    }
  }, [mode, design.template, setDesign]);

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
    const exportWidth = exportRef.current.offsetWidth;
    try {
      const filename =
        mode === "annual"
          ? `ANNUAL-${useJournalStore.getState().annualYear}.png`
          : mode === "single"
            ? `TICKET-${(single?.work.title || "poster").replace(/\s+/g, "-")}.png`
            : `MONTHLY-JOURNAL-${period.fileSlug}.png`;
      await exportPosterPng(exportRef.current, filename);
      setToast(
        mode === "single" && singleMeta?.ticketOnly
          ? "票根已导出 · 透明背景 PNG"
          : `高清海报已导出 ${exportWidth} × ${exportH} px`,
      );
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
    setDesign({ template: "edition", palette: "mist-forest", layout: "a" });
    setToast("已恢复示例模板");
  }

  if (!mounted) {
    return (
      <div className="flex h-dvh items-center justify-center bg-[#F5F3EE]">
        <div className="text-center">
          <div className="font-serif text-[22px] tracking-[0.22em] text-[#252525]">
            MONTHLY JOURNAL
          </div>
          <div className="u-label mt-4">加载中…</div>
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
          {mode === "annual" ? (
            <AnnualEditor />
          ) : mode === "single" ? (
            <SingleEditor />
          ) : mode === "import" ? (
            <ImportPanel />
          ) : (
            <EditorPanel />
          )}
        </section>
        <section className="order-1 h-[58vh] min-h-[380px] shrink-0 lg:order-2 lg:h-auto lg:min-h-0">
          {mode === "single" ? <SingleStage /> : <PreviewStage />}
        </section>
      </main>

      {/* Full-resolution offscreen poster used for PNG export */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: exportW,
          height: ticketOnlyMode ? "auto" : exportH,
          overflow: "hidden",
          opacity: 0,
          pointerEvents: "none",
          zIndex: -1,
        }}
      >
        <div
          ref={exportRef}
          style={{ width: exportW, height: ticketOnlyMode ? "auto" : exportH }}
          className="theme-no-fade"
        >
          {mode === "single" && single ? (
            <SinglePoster
              template={activeSingleTemplate}
              work={single.work}
              meta={singleMeta ?? {}}
              palette={singlePalette}
              serial={serial}
              ticketOnly={ticketOnlyMode}
            />
          ) : (
            <Poster doc={doc} design={design} palette={palette} period={period} />
          )}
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
