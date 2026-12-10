"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useJournalStore } from "@/store/useJournalStore";
import { parseLaketable } from "@/lib/laketable";
import type { ImportedEntry } from "@/lib/laketable";
import { parseMonthlyExcel } from "@/lib/monthly-excel";
import {
  downloadReadingExcelTemplate,
  downloadWatchingExcelTemplate,
  downloadReadingLaketableTemplate,
  downloadWatchingLaketableTemplate,
} from "@/lib/monthly-template";
import { useReadingJournalStore } from "@/store/useReadingJournalStore";
import { collectWeread, type WereadProgress } from "@/lib/weread-client";
import { normalizeBooks } from "@/lib/reading-journal/import/normalize";

const WEREAD_KEY_STORAGE = "weread-api-key";

/**
 * 独立的数据管理模块：导入书影记录 + 导入模板下载 + 清除数据。
 * 与内容编辑（EditorPanel）分离，经顶栏「导入数据」标签页进入。
 */
export function ImportPanel() {
  const docs = useJournalStore((s) => s.docs);

  const stats = useMemo(() => {
    let months = 0;
    let books = 0;
    let films = 0;
    let music = 0;
    for (const d of Object.values(docs)) {
      const n = d.books.length + d.films.length + d.music.length;
      if (n > 0) {
        months++;
        books += d.books.length;
        films += d.films.length;
        music += d.music.length;
      }
    }
    return { months, books, films, music };
  }, [docs]);

  return (
    <div className="flex flex-col bg-white lg:h-full lg:min-h-0">
      <div className="border-b border-[#E2DCD0] px-7 pb-5 pt-6">
        <div className="u-label">DATA — 数据管理</div>
        <div className="mt-2 flex items-end justify-between">
          <h1 className="font-cn text-[21px] tracking-[0.1em] text-[#252525]">导入书影记录</h1>
          <span className="text-[9.5px] tracking-[0.08em] text-[#AAA295]">
            {stats.months > 0
              ? `已归档 ${stats.months} 个月 · 书 ${stats.books} / 影 ${stats.films} / 音 ${stats.music}`
              : "暂无记录"}
          </span>
        </div>
        <p className="mt-2 text-[10px] leading-relaxed tracking-[0.04em] text-[#AAA295]">
          支持语雀多维表格导出的 .laketable / .xlsx 文件（阅读 / 观影），自动识别表格类型并按年月归档，可一次选择多个文件。
        </p>
      </div>

      <div className="slim-scroll min-h-0 flex-1 lg:overflow-y-auto">
        <ImportSection />
        <WereadSection />
        <DangerSection />
        <div className="px-7 py-5">
          <p className="text-[9.5px] leading-relaxed tracking-[0.06em] text-[#B3AA9A]">
            导入的记录与手动编辑互通：重复条目自动跳过，已有内容不会被覆盖；书籍条目会同步进阅读手账。
          </p>
        </div>
      </div>
    </div>
  );
}

function ImportSection() {
  const importEntries = useJournalStore((s) => s.importEntries);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<string | null>(null);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setBusy(true);
    setReport(null);
    try {
      const all: ImportedEntry[] = [];
      let skipped = 0;
      for (const file of Array.from(files)) {
        // 按扩展名分流：xlsx 走 Excel 解析，其余（.laketable / json）走语雀导出解析
        const isExcel = /\.(xlsx|xls)$/i.test(file.name);
        const result = isExcel
          ? parseMonthlyExcel(await file.arrayBuffer())
          : parseLaketable(await file.text());
        all.push(...result.entries);
        skipped += result.skipped;
      }
      if (all.length === 0) {
        setReport(
          skipped > 0 ? `没有可导入的记录（${skipped} 条缺少标题或日期）` : "文件中没有记录",
        );
        return;
      }
      const stats = importEntries(all);
      // 导入互通：书籍条目同步进阅读手账库（已有同书自动跳过、不动书摘）
      let synced = 0;
      try {
        synced = await useReadingJournalStore.getState().syncFromMonthly(all);
      } catch (err) {
        console.warn("同步阅读手账库失败", err);
      }
      setReport(
        `已归档 ${stats.books} 本书、${stats.films} 部影片，覆盖 ${stats.months} 个月份，已跳到最新月份。` +
          (stats.duplicates ? `跳过重复 ${stats.duplicates} 条。` : "") +
          (skipped ? `另有 ${skipped} 条缺少标题或日期，未导入。` : "") +
          (synced > 0 ? `其中 ${synced} 本书已同步进阅读手账。` : ""),
      );
    } catch (error) {
      setReport(error instanceof Error ? `导入失败：${error.message}` : "导入失败，请检查文件格式");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="border-b border-[#E8E3D8] px-7 pb-6 pt-6">
      <button
        type="button"
        disabled={busy}
        onClick={() => fileRef.current?.click()}
        className="w-full border border-[#B9AC94] bg-[#FAF7F0] py-4 text-[10px] tracking-[0.16em] text-[#252525] transition-colors hover:bg-[#F1EDE2] disabled:opacity-60"
      >
        {busy ? "解析导入中…" : "选择 .laketable / .xlsx 文件"}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept=".laketable,.xlsx,application/json"
        multiple
        className="hidden"
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
      {report ? (
        <p className="mt-3 text-[10px] leading-relaxed tracking-[0.04em] text-[#8A6544]">
          {report}
        </p>
      ) : null}
      <div className="mt-5">
        <div className="u-label text-[8px]!">TEMPLATE — 导入模板</div>
        <p className="mt-2 text-[10px] leading-relaxed tracking-[0.04em] text-[#AAA295]">
          下载空白模板填写后导入，列结构与语雀导出文件一致；封面请填图片 URL。
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {(
            [
              ["阅读 · xlsx", downloadReadingExcelTemplate],
              ["观影 · xlsx", downloadWatchingExcelTemplate],
              ["阅读 · laketable", downloadReadingLaketableTemplate],
              ["观影 · laketable", downloadWatchingLaketableTemplate],
            ] as const
          ).map(([label, download]) => (
            <button
              key={label}
              type="button"
              onClick={download}
              className="border border-[#E8E3D8] py-2.5 text-[10px] tracking-[0.08em] text-[#8C8577] transition-colors hover:border-[#B9AC94] hover:text-[#252525]"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/** 微信读书导入：填入官方 API Key，在线拉取完读书目（含划线/想法/书评）写入月度记录与阅读手账 */
function WereadSection() {
  const importEntries = useJournalStore((s) => s.importEntries);
  const [apiKey, setApiKey] = useState("");
  const [keyLoaded, setKeyLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<WereadProgress | null>(null);
  const [report, setReport] = useState<string | null>(null);

  useEffect(() => {
    setApiKey(localStorage.getItem(WEREAD_KEY_STORAGE) ?? "");
    setKeyLoaded(true);
  }, []);

  async function handlePull() {
    const key = apiKey.trim();
    if (!key.startsWith("wrk-")) {
      setReport("请先填入 wrk- 开头的 API Key。获取方式：weread.qq.com/r/weread-skills 扫码登录后复制。");
      return;
    }
    localStorage.setItem(WEREAD_KEY_STORAGE, key);
    setBusy(true);
    setReport(null);
    try {
      const result = await collectWeread(key, setProgress);

      // ① 写入月度记录（按读完日期归档；缺日期的本子只进阅读手账）
      let mStats: { books: number; duplicates: number; months: number } | null = null;
      if (result.monthly.length > 0) {
        mStats = importEntries(result.monthly);
      }

      // ② 写入阅读手账（重复书合并：缺失字段补齐、书摘按内容去重并入）
      const preview = normalizeBooks(result.raw, useReadingJournalStore.getState().books);
      let jBooks = 0;
      let jNotes = 0;
      let jMerged = 0;
      if (preview.valid.length > 0 || preview.duplicates.length > 0) {
        const j = await useReadingJournalStore.getState().commitImport(preview, "merge");
        jBooks = j.books;
        jNotes = j.notes;
      }
      jMerged = preview.duplicates.length;

      setReport(
        `采集完成：${result.stats.books} 本完读书目（书摘 ${result.stats.highlights} / 想法 ${result.stats.thoughts} / 书评 ${result.stats.reviews}）。` +
          (mStats
            ? `月度记录已归档 ${mStats.books} 本、覆盖 ${mStats.months} 个月份${mStats.duplicates ? `，${mStats.duplicates} 本重复已合并信息` : ""}。`
            : "") +
          `阅读手账新增 ${jBooks} 本${jMerged ? `，${jMerged} 本重复已合并（缺失信息补齐、书摘去重并入）` : ""}。` +
          (result.stats.monthlySkipped ? `${result.stats.monthlySkipped} 本缺读完日期，未归档月份。` : "") +
          (result.stats.failed ? `${result.stats.failed} 本采集失败已跳过。` : ""),
      );
    } catch (error) {
      setReport(
        error instanceof Error ? `拉取失败：${error.message}` : "拉取失败，请检查网络后重试",
      );
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  return (
    <section className="border-b border-[#E8E3D8] px-7 pb-6 pt-6">
      <div className="u-label text-[8px]!">WEREAD — 微信读书导入</div>
      <p className="mt-2 text-[10px] leading-relaxed tracking-[0.04em] text-[#AAA295]">
        填入微信读书官方 API Key，在线拉取书架「读完」书目（含读完时间、划线、想法、书评），同时写入月度记录与阅读手账。Key 获取：{" "}
        <a
          href="https://weread.qq.com/r/weread-skills"
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-[#C6BFB0] underline-offset-2 transition-colors hover:text-[#252525] hover:decoration-[#8C8577]"
        >
          weread.qq.com/r/weread-skills
        </a>{" "}
        扫码登录后复制，仅保存在本机浏览器。
      </p>
      <input
        type="password"
        value={apiKey}
        disabled={busy || !keyLoaded}
        onChange={(e) => setApiKey(e.target.value)}
        placeholder="wrk-粘贴你的 API Key"
        spellCheck={false}
        className="mt-3 w-full border border-[#DCD6C9] bg-white px-3 py-2.5 font-mono text-[11px] tracking-[0.04em] text-[#252525] outline-none transition-colors placeholder:text-[#C6BFB0] focus:border-[#B9AC94] disabled:opacity-60"
      />
      <button
        type="button"
        disabled={busy || !keyLoaded}
        onClick={() => void handlePull()}
        className="mt-2 w-full border border-[#B9AC94] bg-[#FAF7F0] py-3 text-[10px] tracking-[0.16em] text-[#252525] transition-colors hover:bg-[#F1EDE2] disabled:opacity-60"
      >
        {busy
          ? progress
            ? `采集中 ${progress.done}/${progress.total}：「${progress.title.slice(0, 18)}${progress.title.length > 18 ? "…" : ""}」`
            : "连接微信读书…"
          : "拉取微信读书数据"}
      </button>
      {report ? (
        <p className="mt-3 text-[10px] leading-relaxed tracking-[0.04em] text-[#8A6544]">
          {report}
        </p>
      ) : null}
    </section>
  );
}

/** 危险操作区：清空全部月度记录（含各月份作品、本期最爱、单本/年度信息），需二次确认 */
function DangerSection() {
  const clearAllData = useJournalStore((s) => s.clearAllData);

  return (
    <section className="px-7 pb-6 pt-6">
      <div className="u-label text-[8px]!">DANGER ZONE — 清除数据</div>
      <p className="mt-2 text-[10px] leading-relaxed tracking-[0.04em] text-[#AAA295]">
        删除所有月份的书影记录、本期最爱与单本海报补充信息，操作不可恢复；配色等视觉设置保留。
      </p>
      <button
        type="button"
        onClick={() => {
          if (
            window.confirm(
              "确定清空书影音月度记录的全部数据吗？\n\n将删除所有月份的书籍/电影/音乐记录、本期最爱与单本海报补充信息，且不可恢复。",
            )
          ) {
            clearAllData();
          }
        }}
        className="mt-3 w-full border border-dashed border-[#D8B7A9] py-3 text-[10px] tracking-[0.16em] text-[#B0553E] transition-colors hover:border-[#B0553E] hover:bg-[#B0553E]/5"
      >
        清除全部月度数据
      </button>
    </section>
  );
}
