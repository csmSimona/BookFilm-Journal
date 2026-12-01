"use client";

import { Download, Loader2 } from "lucide-react";
import { useJournalStore } from "@/store/useJournalStore";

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

  const savedLabel = lastSavedAt
    ? `${String(new Date(lastSavedAt).getHours()).padStart(2, "0")}:${String(
        new Date(lastSavedAt).getMinutes(),
      ).padStart(2, "0")} 已保存`
    : "自动保存";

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
      </div>

      <div className="flex shrink-0 items-center gap-3 lg:gap-5">
        <span className="hidden text-[9px] tracking-[0.12em] text-[#AAA295] md:block">
          {savedLabel}
        </span>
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
