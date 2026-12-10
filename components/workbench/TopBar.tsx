"use client";

import { useMemo } from "react";
import { Download, Loader2 } from "lucide-react";
import { useJournalStore } from "@/store/useJournalStore";
import { EditorSelect } from "@/components/editor/EditorSelect";

export function TopBar({
  exporting,
  onExport,
  onSave,
  onReset,
}: {
  exporting: boolean;
  onExport: () => void;
  onSave: () => void;
  onReset: () => void;
}) {
  const lastSavedAt = useJournalStore((s) => s.lastSavedAt);
  const mode = useJournalStore((s) => s.mode);
  const setMode = useJournalStore((s) => s.setMode);
  const docs = useJournalStore((s) => s.docs);
  const annualYear = useJournalStore((s) => s.annualYear);
  const setAnnualYear = useJournalStore((s) => s.setAnnualYear);

  const savedLabel = lastSavedAt
    ? `${String(new Date(lastSavedAt).getHours()).padStart(2, "0")}:${String(
        new Date(lastSavedAt).getMinutes(),
      ).padStart(2, "0")} 已保存`
    : "自动保存";

  // 可选年度：所有记录年份 + 当前年度，倒序
  const yearOptions = useMemo(() => {
    const years = new Set<number>([new Date().getFullYear()]);
    Object.keys(docs).forEach((k) => years.add(Number(k.split("-")[0])));
    return [...years].sort((a, b) => b - a).map((y) => ({ value: String(y), label: `${y} 年度回顾` }));
  }, [docs]);

  return (
    <header className="flex h-[58px] shrink-0 items-center justify-between border-b border-[#DDD7CB] bg-[#F5F3EE] px-4 lg:h-[66px] lg:px-7">
      <div className="flex min-w-0 items-center gap-3">
        <span className="h-[7px] w-[7px] shrink-0 bg-[#8A6544]" />
        <span className="font-serif text-[14px] tracking-[0.2em] text-[#252525] lg:text-[15px]">
          MONTHLY JOURNAL
        </span>
        <span className="hidden h-4 w-px bg-[#D8D1C2] sm:block" />
        <span className="hidden text-[10.5px] tracking-[0.24em] text-[#8C8577] sm:block">
          书影音月度记录
        </span>

        {/* 月度 / 年度 / 单本 切换 */}
        <div className="ml-3 hidden items-center gap-3 border-l border-[#D8D1C2] pl-3 sm:flex">
          <button
            type="button"
            onClick={() => setMode("monthly")}
            className={cnTab(mode === "monthly")}
          >
            月度
          </button>
          <span className="h-3 w-px bg-[#D8D1C2]" />
          <button
            type="button"
            onClick={() => setMode("annual")}
            className={cnTab(mode === "annual")}
          >
            年度回顾
          </button>
          <span className="h-3 w-px bg-[#D8D1C2]" />
          <button
            type="button"
            onClick={() => setMode("single")}
            className={cnTab(mode === "single")}
          >
            单本作品
          </button>
          <span className="h-3 w-px bg-[#D8D1C2]" />
          <button
            type="button"
            onClick={() => setMode("import")}
            className={cnTab(mode === "import")}
          >
            导入数据
          </button>
          {mode === "annual" ? (
            <EditorSelect
              value={String(annualYear ?? new Date().getFullYear())}
              options={yearOptions}
              onChange={(v) => setAnnualYear(Number(v))}
              className="w-[108px] border-b-0 pb-1 pl-2 pr-5 text-[11px]"
            />
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3 lg:gap-5">
        <span className="hidden text-[9px] tracking-[0.12em] text-[#AAA295] md:block">
          {savedLabel}
        </span>
        <a
          href="/gallery"
          target="_blank"
          rel="noreferrer"
          className="hidden text-[10px] tracking-[0.14em] text-[#8C8577] transition-colors hover:text-[#252525] lg:block"
        >
          主题画廊
        </a>
        <a
          href="/reading-journal"
          target="_blank"
          rel="noreferrer"
          className="hidden text-[10px] tracking-[0.14em] text-[#8C8577] transition-colors hover:text-[#252525] lg:block"
        >
          阅读手账
        </a>
        <button
          type="button"
          onClick={onReset}
          className="hidden text-[10px] tracking-[0.14em] text-[#8C8577] transition-colors hover:text-[#252525] sm:block"
        >
          恢复示例
        </button>
        <button
          type="button"
          onClick={onSave}
          className="text-[10px] tracking-[0.14em] text-[#5B5548] transition-colors hover:text-[#252525]"
        >
          保存
        </button>
        <button
          type="button"
          onClick={onExport}
          disabled={exporting}
          className="flex h-9 items-center gap-2 bg-[#252525] px-3.5 text-[10px] tracking-[0.16em] text-[#F5F3EE] transition-colors hover:bg-[#3B3730] disabled:cursor-wait disabled:opacity-70 lg:px-4"
        >
          {exporting ? (
            <Loader2 size={12} strokeWidth={1.6} className="animate-spin" />
          ) : (
            <Download size={12} strokeWidth={1.6} />
          )}
          {exporting ? "导出中" : "导出海报"}
        </button>
      </div>
    </header>
  );
}

function cnTab(active: boolean) {
  return [
    "text-[10px] tracking-[0.14em] transition-colors",
    active ? "text-[#252525]" : "text-[#9A9282] hover:text-[#5B5548]",
  ].join(" ");
}
