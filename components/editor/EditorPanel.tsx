"use client";

import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import {
  monthKey,
  selectActiveDoc,
  useJournalStore,
  usePeriod,
  usePeriodKeys,
  useViewDoc,
} from "@/store/useJournalStore";
import { parseLaketable } from "@/lib/laketable";
import type { ImportedEntry } from "@/lib/laketable";
import { CATEGORY_META, MONTH_CN, flattenWorks } from "@/lib/types";
import type { Category, PeriodMode, Work } from "@/lib/types";
import { WorkItem } from "./WorkItem";

const YEARS = Array.from({ length: 2030 - 2016 + 1 }, (_, i) => 2016 + i);
const QUARTERS = [1, 2, 3, 4];

function SectionLabel({
  index,
  cn,
  en,
  count,
  unit,
  onAdd,
}: {
  index: string;
  cn: string;
  en: string;
  count: number;
  unit: string;
  onAdd: () => void;
}) {
  return (
    <div className="flex items-baseline justify-between px-7 pb-2 pt-6">
      <div className="flex items-baseline gap-2.5">
        <span className="text-[9px] tracking-[0.18em] text-[#8A6544]">{index}</span>
        <span className="font-cn text-[15px] tracking-[0.2em] text-[#252525]">{cn}</span>
        <span className="u-label text-[7.5px]!">{en}</span>
        <span className="text-[9px] text-[#B3AA9A]">
          {String(count).padStart(2, "0")} {unit}
        </span>
      </div>
      <button
        type="button"
        onClick={onAdd}
        className="flex items-center gap-1 text-[10px] tracking-[0.12em] text-[#8C8577] transition-colors hover:text-[#252525]"
      >
        <Plus size={11} strokeWidth={1.5} />
        添加
      </button>
    </div>
  );
}

const RANGE_OPTIONS: { id: PeriodMode; label: string; en: string }[] = [
  { id: "month", label: "单月", en: "MONTH" },
  { id: "quarter", label: "季度", en: "QUARTER" },
  { id: "custom", label: "多月份", en: "MULTI" },
];

function RangeTabs() {
  const mode = useJournalStore((s) => s.periodMode);
  const setPeriodMode = useJournalStore((s) => s.setPeriodMode);

  return (
    <div>
      <div className="u-label text-[8px]!">RANGE — 统计范围</div>
      <div className="mt-2 flex border border-[#DCD6C9]">
        {RANGE_OPTIONS.map((option, i) => {
          const active = mode === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => setPeriodMode(option.id)}
              className={[
                "flex flex-1 items-baseline justify-center gap-1.5 py-2 text-[11px] tracking-[0.12em] transition-colors",
                i > 0 ? "border-l border-[#DCD6C9]" : "",
                active
                  ? "bg-[#252525] text-[#F5F3EE]"
                  : "text-[#8C8577] hover:text-[#252525]",
              ].join(" ")}
            >
              {option.label}
              <span className="text-[7px] tracking-[0.14em] opacity-60">{option.en}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function worksInMonths(
  docs: Record<string, { books: unknown[]; films: unknown[]; music: unknown[] }>,
  keys: string[],
) {
  return keys.reduce((sum, key) => {
    const doc = docs[key];
    return doc ? sum + doc.books.length + doc.films.length + doc.music.length : sum;
  }, 0);
}

function QuarterPicker() {
  const docs = useJournalStore((s) => s.docs);
  const quarter = useJournalStore((s) => s.quarter);
  const setQuarter = useJournalStore((s) => s.setQuarter);

  return (
    <div className="mt-4">
      <div className="u-label text-[8px]!">QUARTER — 季度范围</div>
      <label className="relative mt-1 block">
        <select
          value={quarter.year}
          onChange={(e) => setQuarter(Number(e.target.value), quarter.quarter)}
          className="w-full appearance-none border-b border-[#DDD7CB] bg-transparent py-2 pr-5 font-serif text-[15px] tracking-[0.06em] text-[#252525] outline-none focus:border-[#252525]"
        >
          {YEARS.map((y) => (
            <option key={y} value={y}>
              {y} 年
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-1 top-[9px] text-[10px] text-[#B3AA9A]">
          ⌄
        </span>
      </label>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {QUARTERS.map((q) => {
          const keys = [0, 1, 2].map((i) => monthKey(quarter.year, (q - 1) * 3 + i + 1));
          const count = worksInMonths(docs, keys);
          const active = quarter.quarter === q;
          return (
            <button
              key={q}
              type="button"
              onClick={() => setQuarter(quarter.year, q)}
              className={[
                "border py-2 transition-colors",
                active
                  ? "border-[#252525] bg-[#252525] text-[#F5F3EE]"
                  : "border-[#DCD6C9] text-[#5B5548] hover:border-[#B9AC94]",
              ].join(" ")}
            >
              <div className="text-[11px] tracking-[0.14em]">Q{q}</div>
              <div className="mt-1 text-[8px] tracking-[0.08em] opacity-60">{count} 件</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CustomPicker() {
  const docs = useJournalStore((s) => s.docs);
  const activeKey = useJournalStore((s) => s.activeKey);
  const customKeys = useJournalStore((s) => s.customKeys);
  const toggleCustomMonth = useJournalStore((s) => s.toggleCustomMonth);
  const clearCustomMonths = useJournalStore((s) => s.clearCustomMonths);
  const [year, setYear] = useState(Number(activeKey.split("-")[0]));
  const selected = new Set(customKeys);

  return (
    <div className="mt-4">
      <div className="flex items-baseline justify-between">
        <div className="u-label text-[8px]!">MULTI — 多月份范围</div>
        <button
          type="button"
          onClick={clearCustomMonths}
          className="text-[9px] tracking-[0.1em] text-[#AAA295] transition-colors hover:text-[#252525]"
        >
          清空
        </button>
      </div>
      <label className="relative mt-1 block">
        <select
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="w-full appearance-none border-b border-[#DDD7CB] bg-transparent py-2 pr-5 font-serif text-[15px] tracking-[0.06em] text-[#252525] outline-none focus:border-[#252525]"
        >
          {YEARS.map((y) => (
            <option key={y} value={y}>
              {y} 年
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-1 top-[9px] text-[10px] text-[#B3AA9A]">
          ⌄
        </span>
      </label>
      <div className="mt-2 grid grid-cols-4 gap-1.5">
        {MONTH_CN.map((label, index) => {
          const key = monthKey(year, index + 1);
          const count = worksInMonths(docs, [key]);
          const active = selected.has(key);
          return (
            <button
              key={key}
              type="button"
              disabled={!active && count === 0}
              onClick={() => toggleCustomMonth(key)}
              className={[
                "border py-1.5 text-[10px] tracking-[0.06em] transition-colors",
                active
                  ? "border-[#252525] bg-[#252525] text-[#F5F3EE]"
                  : count === 0
                    ? "border-[#EFEAE0] text-[#CDC6B8]"
                    : "border-[#DCD6C9] text-[#5B5548] hover:border-[#B9AC94]",
              ].join(" ")}
            >
              {label}
              <span className="ml-1 text-[7.5px] opacity-60">{count}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[9.5px] leading-relaxed tracking-[0.04em] text-[#AAA295]">
        可跨年份连续点选，已选 {customKeys.length} 个月
        {customKeys.length
          ? `：${customKeys.slice(0, 4).join("、")}${customKeys.length > 4 ? " 等" : ""}`
          : "（未选择时显示当前月份）"}
      </p>
    </div>
  );
}

function AggregateSummary() {
  const view = useViewDoc();
  const period = usePeriod();
  const keys = usePeriodKeys();
  const docs = useJournalStore((s) => s.docs);
  const setActiveKey = useJournalStore((s) => s.setActiveKey);
  const setPeriodMode = useJournalStore((s) => s.setPeriodMode);
  const setPeriodFavorite = useJournalStore((s) => s.setPeriodFavorite);

  const existing = keys.filter((key) => docs[key]);
  const latest = existing[existing.length - 1] ?? null;
  const works = flattenWorks(view);
  const total = view.books.length + view.films.length + view.music.length;
  const stats = [
    ["阅读", view.books.length],
    ["观影", view.films.length],
    ["音乐", view.music.length],
  ] as const;

  return (
    <section className="border-b border-[#E8E3D8] px-7 pb-7 pt-6">
      <div className="u-label text-[8px]!">SUMMARY — 汇总预览</div>
      <p className="mt-2 text-[10.5px] leading-relaxed tracking-[0.04em] text-[#5B5548]">
        {period.cn} · {period.rangeText}
        <br />
        范围内 {existing.length} 个月，共 {total} 件作品
      </p>
      <div className="mt-4 grid grid-cols-3 border-t border-[#E8E3D8] pt-4">
        {stats.map(([label, value]) => (
          <div key={label}>
            <div className="font-serif text-[26px] leading-none text-[#252525]">
              {String(value).padStart(2, "0")}
            </div>
            <div className="u-label mt-2 text-[7px]!">{label}</div>
          </div>
        ))}
      </div>
      <div className="mt-6">
        <div className="u-label text-[8px]!">FAVORITE — 本期最爱</div>
        <label className="relative block">
          <select
            value={view.favorite}
            onChange={(e) => setPeriodFavorite(e.target.value)}
            className="mt-1 w-full appearance-none border-b border-[#DDD7CB] bg-transparent py-2 pr-5 font-cn text-[13px] tracking-[0.06em] text-[#252525] outline-none focus:border-[#252525]"
          >
            <option value="">— 未选择 —</option>
            {works
              .filter((entry) => entry.work.title)
              .map((entry) => (
                <option key={entry.work.id} value={entry.work.title}>
                  {entry.work.title}
                </option>
              ))}
          </select>
          <span className="pointer-events-none absolute right-1 top-[11px] text-[10px] text-[#B3AA9A]">
            ⌄
          </span>
        </label>
      </div>
      <p className="mt-4 text-[9.5px] leading-relaxed tracking-[0.04em] text-[#AAA295]">
        本期最爱可按当前汇总范围单独选择；下方可按月份增删改作品，主题仍按单月保存。
      </p>
      {latest ? (
        <button
          type="button"
          onClick={() => {
            setActiveKey(latest);
            setPeriodMode("month");
          }}
          className="mt-4 w-full border border-[#DCD6C9] py-2.5 text-[10px] tracking-[0.14em] text-[#5B5548] transition-colors hover:border-[#B9AC94] hover:text-[#252525]"
        >
          切到 {latest.replace("-", " 年 ")} 月编辑
        </button>
      ) : null}
    </section>
  );
}

const EMPTY_WORKS: Work[] = [];

/** 汇总视图下按月切换编辑：每个月份各自增删改与排序。 */
function AggregateEditor() {
  const docs = useJournalStore((s) => s.docs);
  const keys = usePeriodKeys();
  const setActiveKey = useJournalStore((s) => s.setActiveKey);
  const setPeriodMode = useJournalStore((s) => s.setPeriodMode);
  const [picked, setPicked] = useState<string | null>(null);

  const active = picked && keys.includes(picked) ? picked : (keys[keys.length - 1] ?? null);
  if (!active) {
    return (
      <section className="border-b border-[#E8E3D8] px-7 pb-6 pt-6">
        <div className="u-label text-[8px]!">EDIT — 按月编辑</div>
        <p className="mt-2 text-[10.5px] leading-relaxed tracking-[0.04em] text-[#AAA295]">
          当前范围内还没有月份记录，请先在上方选择月份。
        </p>
      </section>
    );
  }

  const doc = docs[active];
  const [year, month] = active.split("-").map(Number);
  const counts = {
    books: doc?.books.length ?? 0,
    films: doc?.films.length ?? 0,
    music: doc?.music.length ?? 0,
  };

  return (
    <>
      <section className="border-b border-[#E8E3D8] px-7 pb-6 pt-6">
        <div className="flex items-baseline justify-between">
          <div className="u-label text-[8px]!">EDIT — 按月编辑</div>
          <button
            type="button"
            onClick={() => {
              setActiveKey(active);
              setPeriodMode("month");
            }}
            className="text-[9px] tracking-[0.1em] text-[#AAA295] transition-colors hover:text-[#252525]"
          >
            切到单月编辑 →
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {keys.map((key) => {
            const [y, m] = key.split("-").map(Number);
            const isActive = key === active;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setPicked(key)}
                className={[
                  "border px-2 py-1 text-[10px] tracking-[0.06em] transition-colors",
                  isActive
                    ? "border-[#252525] bg-[#252525] text-[#F5F3EE]"
                    : "border-[#DCD6C9] text-[#5B5548] hover:border-[#B9AC94]",
                ].join(" ")}
              >
                {MONTH_CN[m - 1]}
                <span className="ml-1 text-[7.5px] opacity-60">{y}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-[10.5px] leading-relaxed tracking-[0.04em] text-[#5B5548]">
          正在编辑 {year} 年 {MONTH_CN[month - 1]} · 书 {counts.books} / 影 {counts.films} / 音{" "}
          {counts.music}
        </p>
      </section>
      <WorkSection category="books" docKey={active} />
      <WorkSection category="films" docKey={active} />
      <WorkSection category="music" docKey={active} />
    </>
  );
}

function WorkSection({ category, docKey }: { category: Category; docKey?: string }) {
  const activeKey = useJournalStore((s) => s.activeKey);
  const key = docKey ?? activeKey;
  const list = useJournalStore((s) => s.docs[key]?.[category] ?? EMPTY_WORKS);
  const addWork = useJournalStore((s) => s.addWork);
  const moveWork = useJournalStore((s) => s.moveWork);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const meta = CATEGORY_META[category];

  return (
    <section className="border-b border-[#E8E3D8] pb-1">
      <SectionLabel
        index={meta.index}
        cn={meta.cn}
        en={meta.en}
        count={list.length}
        unit={meta.unit}
        onAdd={() => addWork(category, docKey)}
      />
      {list.length === 0 ? (
        <div className="px-7 pb-5 pt-2">
          <button
            type="button"
            onClick={() => addWork(category, docKey)}
            className="w-full border border-dashed border-[#DCD6C9] py-4 text-[10px] tracking-[0.18em] text-[#B3AA9A] transition-colors hover:border-[#B9AC94] hover:text-[#8C8577]"
          >
            + 添加第一条{meta.cn}记录
          </button>
        </div>
      ) : (
        list.map((work, index) => (
          <WorkItem
            key={work.id}
            category={category}
            work={work}
            index={index}
            docKey={docKey}
            dragging={dragIndex === index}
            dragOver={overIndex === index && dragIndex !== null && dragIndex !== index}
            onDragStart={(i) => setDragIndex(i)}
            onDragOver={(i) => setOverIndex(i)}
            onDrop={(i) => {
              if (dragIndex !== null) moveWork(category, dragIndex, i, docKey);
              setDragIndex(null);
              setOverIndex(null);
            }}
            onDragEnd={() => {
              setDragIndex(null);
              setOverIndex(null);
            }}
          />
        ))
      )}
    </section>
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
        const result = parseLaketable(await file.text());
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
      setReport(
        `已归档 ${stats.books} 本书、${stats.films} 部影片，覆盖 ${stats.months} 个月份，已跳到最新月份。` +
          (stats.duplicates ? `跳过重复 ${stats.duplicates} 条。` : "") +
          (skipped ? `另有 ${skipped} 条缺少标题或日期，未导入。` : ""),
      );
    } catch (error) {
      setReport(error instanceof Error ? `导入失败：${error.message}` : "导入失败，请检查文件格式");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="border-b border-[#E8E3D8] px-7 pb-6 pt-6">
      <div className="u-label text-[8px]!">IMPORT — 导入书影记录</div>
      <p className="mt-2 text-[10px] leading-relaxed tracking-[0.04em] text-[#AAA295]">
        支持飞书多维表格导出的 .laketable 文件（阅读 / 观影），自动按年月归档，可一次选择多个文件。
      </p>
      <button
        type="button"
        disabled={busy}
        onClick={() => fileRef.current?.click()}
        className="mt-3 w-full border border-dashed border-[#DCD6C9] py-3 text-[10px] tracking-[0.16em] text-[#8C8577] transition-colors hover:border-[#B9AC94] hover:text-[#252525] disabled:opacity-60"
      >
        {busy ? "解析导入中…" : "选择 .laketable 文件"}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept=".laketable,application/json"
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
    </section>
  );
}

export function EditorPanel() {
  const doc = useJournalStore(selectActiveDoc);
  const view = useViewDoc();
  const period = usePeriod();
  const periodMode = useJournalStore((s) => s.periodMode);
  const docs = useJournalStore((s) => s.docs);
  const activeKey = useJournalStore((s) => s.activeKey);
  const setActiveMonth = useJournalStore((s) => s.setActiveMonth);
  const setActiveKey = useJournalStore((s) => s.setActiveKey);
  const setMeta = useJournalStore((s) => s.setMeta);
  const allWorks = flattenWorks(doc);
  const counts = { books: doc.books.length, films: doc.films.length, music: doc.music.length };
  const viewWorks = flattenWorks(view);

  const archive = Object.values(docs)
    .filter((d) => d.books.length + d.films.length + d.music.length > 0)
    .sort((a, b) => b.year * 12 + b.month - (a.year * 12 + a.month));
  const activeInArchive = archive.some((d) => monthKey(d.year, d.month) === activeKey);
  const isMonth = periodMode === "month";

  return (
    <div className="flex flex-col bg-white lg:h-full lg:min-h-0">
      <div className="border-b border-[#E2DCD0] px-7 pb-5 pt-6">
        <div className="u-label">{isMonth ? "CONTENT — 内容编辑" : "PERIOD — 统计范围"}</div>
        <div className="mt-2 flex items-end justify-between">
          <h1 className="font-cn text-[21px] tracking-[0.1em] text-[#252525]">
            {isMonth ? "编辑本期" : "汇总预览"}
          </h1>
          <span className="text-[9.5px] tracking-[0.08em] text-[#AAA295]">
            {isMonth ? `共收录 ${allWorks.length} 件作品` : `共 ${viewWorks.length} 件作品`}
          </span>
        </div>
      </div>

      <div className="slim-scroll min-h-0 flex-1 lg:overflow-y-auto">
        <section className="border-b border-[#E8E3D8] px-7 pb-6 pt-5">
          <RangeTabs />

          {isMonth ? (
            <>
              <div className="u-label mt-5 text-[8px]!">MONTH — 年月</div>
              <div className="mt-2 flex gap-3">
                <label className="relative flex-1">
                  <select
                    value={doc.year}
                    onChange={(e) => setActiveMonth(Number(e.target.value), doc.month)}
                    className="w-full appearance-none border-b border-[#DDD7CB] bg-transparent py-2 pr-5 font-serif text-[15px] tracking-[0.06em] text-[#252525] outline-none focus:border-[#252525]"
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y} 年
                      </option>
                    ))}
                  </select>
                  <span className="pointer-events-none absolute right-1 top-[9px] text-[10px] text-[#B3AA9A]">
                    ⌄
                  </span>
                </label>
                <label className="relative flex-1">
                  <select
                    value={doc.month}
                    onChange={(e) => setActiveMonth(doc.year, Number(e.target.value))}
                    className="w-full appearance-none border-b border-[#DDD7CB] bg-transparent py-2 pr-5 font-cn text-[14px] tracking-[0.12em] text-[#252525] outline-none focus:border-[#252525]"
                  >
                    {MONTH_CN.map((m, i) => (
                      <option key={m} value={i + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <span className="pointer-events-none absolute right-1 top-[9px] text-[10px] text-[#B3AA9A]">
                    ⌄
                  </span>
                </label>
              </div>

              {archive.length > 0 ? (
                <div className="mt-4">
                  <div className="u-label text-[8px]!">ARCHIVE — 月度归档</div>
                  <label className="relative block">
                    <select
                      value={activeInArchive ? activeKey : ""}
                      onChange={(e) => {
                        if (e.target.value) setActiveKey(e.target.value);
                      }}
                      className="mt-1 w-full appearance-none border-b border-[#DDD7CB] bg-transparent py-2 pr-5 font-cn text-[12.5px] tracking-[0.06em] text-[#252525] outline-none focus:border-[#252525]"
                    >
                      {!activeInArchive ? (
                        <option value="">本月暂无记录 — 跳转到已归档月份</option>
                      ) : null}
                      {archive.map((d) => (
                        <option key={monthKey(d.year, d.month)} value={monthKey(d.year, d.month)}>
                          {d.year} 年 {d.month} 月 · 书 {d.books.length} / 影 {d.films.length} / 音{" "}
                          {d.music.length}
                        </option>
                      ))}
                    </select>
                    <span className="pointer-events-none absolute right-1 top-[11px] text-[10px] text-[#B3AA9A]">
                      ⌄
                    </span>
                  </label>
                </div>
              ) : null}

              <div className="mt-4">
                <div className="u-label text-[8px]!">THEME — 本月主题</div>
                <input
                  value={doc.theme}
                  onChange={(e) => setMeta({ theme: e.target.value })}
                  placeholder="例如：在日常中寻找灵感"
                  className="field-line field-serif mt-1"
                />
              </div>
            </>
          ) : periodMode === "quarter" ? (
            <QuarterPicker />
          ) : (
            <CustomPicker />
          )}
        </section>

        {isMonth ? (
          <>
            <WorkSection category="books" />
            <WorkSection category="films" />
            <WorkSection category="music" />

            <section className="border-b border-[#E8E3D8] px-7 pb-7 pt-6">
              <div className="flex items-end justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="u-label text-[8px]!">FAVORITE — 本期最爱</div>
                  <label className="relative block">
                    <select
                      value={doc.favorite}
                      onChange={(e) => setMeta({ favorite: e.target.value })}
                      className="mt-1 w-full appearance-none border-b border-[#DDD7CB] bg-transparent py-2 pr-5 font-cn text-[13px] tracking-[0.06em] text-[#252525] outline-none focus:border-[#252525]"
                    >
                      <option value="">— 未选择 —</option>
                      {allWorks
                        .filter((entry) => entry.work.title)
                        .map((entry) => (
                          <option key={entry.work.id} value={entry.work.title}>
                            {entry.work.title}
                          </option>
                        ))}
                    </select>
                    <span className="pointer-events-none absolute right-1 top-[11px] text-[10px] text-[#B3AA9A]">
                      ⌄
                    </span>
                  </label>
                </div>
                <div className="shrink-0 pb-2 text-right">
                  <div className="font-serif text-[24px] leading-none text-[#252525]">
                    {String(counts.books).padStart(2, "0")}
                    <span className="mx-1 text-[#C9C1B2]">/</span>
                    {String(counts.films).padStart(2, "0")}
                    <span className="mx-1 text-[#C9C1B2]">/</span>
                    {String(counts.music).padStart(2, "0")}
                  </div>
                  <div className="u-label mt-2 text-[7px]!">READ / WATCH / LISTEN</div>
                </div>
              </div>
            </section>
          </>
        ) : (
          <>
            <AggregateSummary />
            <AggregateEditor />
          </>
        )}

        <ImportSection />

        <div className="px-7 py-5">
          <p className="text-[9.5px] leading-relaxed tracking-[0.06em] text-[#B3AA9A]">
            {period.isAggregate
              ? "当前为汇总视图，可按月份直接编辑作品；主题与月度归档在单月视图中修改，修改会实时同步到右侧海报。"
              : "修改会实时同步到右侧海报，并自动保存在当前浏览器。上传的封面建议使用竖版图片。"}
          </p>
        </div>
      </div>
    </div>
  );
}
