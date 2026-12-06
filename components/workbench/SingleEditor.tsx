"use client";

import { useMemo } from "react";
import {
  useJournalStore,
  useSingleWork,
  useWorkSerial,
} from "@/store/useJournalStore";
import type { SingleCategory, SingleTemplateId, SingleWorkMeta } from "@/lib/types";
import { cn } from "@/lib/utils";
import { RatingInput } from "@/components/editor/RatingInput";
import { EditorSelect } from "@/components/editor/EditorSelect";

/**
 * 单本作品海报编辑面板：选择类型与记录 → 补充信息 → 评分展示 → 评论编辑 → 署名。
 * 不重复填写已有作品信息；补充字段只在有数据时展示到海报上。
 */

const EMPTY: SingleWorkMeta = {};

function Field({
  label,
  value,
  onChange,
  placeholder,
  textarea,
}: {
  label: string;
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  textarea?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-[7.5px] tracking-[0.2em] text-[#B3AA9A]">{label}</span>
      {textarea ? (
        <textarea
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={4}
          className="mt-1 w-full resize-none border border-[#D8D1C2] bg-transparent px-2 py-1.5 text-[12px] leading-relaxed text-[#252525] outline-none focus:border-[#252525]"
        />
      ) : (
        <input
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="field-line field-serif mt-0.5"
        />
      )}
    </label>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-[#E8E3D8] px-6 pb-5 pt-5">
      <div className="u-label text-[8px]!">{title}</div>
      {children}
    </section>
  );
}

export function SingleEditor() {
  const docs = useJournalStore((s) => s.docs);
  const singleCategory = useJournalStore((s) => s.singleCategory);
  const setSingleCategory = useJournalStore((s) => s.setSingleCategory);
  const singleRef = useJournalStore((s) => s.singleRef);
  const setSingleRef = useJournalStore((s) => s.setSingleRef);
  const singleMetas = useJournalStore((s) => s.singleMetas);
  const setSingleMeta = useJournalStore((s) => s.setSingleMeta);
  const setSingleTemplate = useJournalStore((s) => s.setSingleTemplate);
  const updateWork = useJournalStore((s) => s.updateWork);
  const single = useSingleWork();
  const workSerial = useWorkSerial(single?.work.id);
  // 序号默认值（自动计数）：无数据时显示 01 占位
  const defaultSerial = workSerial ?? { index: 1, allIndex: 1 };

  /** 全部该类型作品（按年份月份倒序），直接读取已有月度记录。 */
  const records = useMemo(() => {
    const list: { key: string; workId: string; label: string }[] = [];
    for (const [key, doc] of Object.entries(docs)) {
      for (const work of doc[singleCategory]) {
        if (!work.title) continue;
        const [y, m] = key.split("-").map(Number);
        list.push({
          key,
          workId: work.id,
          label: `${y} 年 ${m} 月 · ${work.title}${work.creator ? ` · ${work.creator}` : ""}`,
        });
      }
    }
    return list.sort((a, b) => b.key.localeCompare(a.key));
  }, [docs, singleCategory]);

  const meta = single ? (singleMetas[single.work.id] ?? EMPTY) : EMPTY;
  const patchMeta = (patch: Partial<SingleWorkMeta>) => {
    if (single) setSingleMeta(single.work.id, patch);
  };

  function pick(workId: string) {
    const found = records.find((r) => r.workId === workId);
    if (!found) return;
    setSingleRef({ key: found.key, workId });
    // 未设置过模板时，按类型给默认模板（票根为本次重点模板）
    const existing = singleMetas[workId];
    if (!existing?.template) {
      const fallback: SingleTemplateId =
        singleCategory === "books" ? "book_ticket" : "film_ticket";
      setSingleMeta(workId, { template: fallback });
    }
  }

  return (
    <div className="flex flex-col bg-white lg:h-full lg:min-h-0">
      <div className="border-b border-[#E2DCD0] px-6 pb-5 pt-6">
        <div className="u-label">SINGLE — 单本作品海报</div>
        <div className="mt-2 flex items-end justify-between">
          <h1 className="font-cn text-[20px] tracking-[0.1em] text-[#252525]">单本收藏</h1>
          <span className="text-[9px] tracking-[0.08em] text-[#AAA295]">
            读完一本 / 一部，做一张收藏海报
          </span>
        </div>
      </div>

      <div className="slim-scroll min-h-0 flex-1 lg:overflow-y-auto">
        {/* 类型 + 作品选择 */}
        <Section title="WORK — 选择作品">
          <div className="mt-2 flex border border-[#DCD6C9]">
            {(
              [
                { id: "books", label: "书籍海报", en: "BOOK" },
                { id: "films", label: "电影海报", en: "FILM" },
              ] as const
            ).map((option, i) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setSingleCategory(option.id as SingleCategory)}
                className={cn(
                  "flex flex-1 items-baseline justify-center gap-1.5 py-2 text-[11px] tracking-[0.12em] transition-colors",
                  i > 0 && "border-l border-[#DCD6C9]",
                  singleCategory === option.id
                    ? "bg-[#252525] text-[#F5F3EE]"
                    : "text-[#8C8577] hover:text-[#252525]",
                )}
              >
                {option.label}
                <span className="text-[7px] tracking-[0.14em] opacity-60">{option.en}</span>
              </button>
            ))}
          </div>

          <div className="mt-3">
            <EditorSelect
              value={singleRef?.workId ?? ""}
              onChange={pick}
              placeholder={`— 选择${singleCategory === "books" ? "一本书" : "一部电影"} —`}
              options={records.map((r) => ({ value: r.workId, label: r.label }))}
              className="text-[12.5px] tracking-[0.04em]"
            />
          </div>
          <p className="mt-2 text-[9.5px] leading-relaxed tracking-[0.04em] text-[#AAA295]">
            直接读取月度记录中的作品，不会重复创建数据；模板与配色按作品独立保存。
          </p>
        </Section>

        {single ? (
          <>
            {/* 补充信息 */}
            <Section title="INFO — 作品信息（来自月度记录）">
              {/* 只读回显：当前所选作品的基本信息，来自月度记录 */}
              <div className="mt-2 flex items-center gap-3 border border-[#E8E3D8] bg-[#FAF8F2] px-3 py-2.5">
                {single.work.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={single.work.cover}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-12 w-9 flex-none object-cover ring-1 ring-black/10"
                  />
                ) : null}
                <div className="min-w-0">
                  <div className="truncate font-cn text-[13px] tracking-[0.04em] text-[#252525]">
                    {single.work.title}
                  </div>
                  <div className="mt-0.5 truncate text-[10px] tracking-[0.04em] text-[#8C8577]">
                    {[single.work.creator, single.work.year].filter(Boolean).join(" · ") || "—"}
                  </div>
                </div>
                <span className="ml-auto flex-none font-serif text-[13px] tabular-nums text-[#6F675A]">
                  {single.work.rating ? (single.work.rating * 2).toFixed(1) : "—"}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
                {singleCategory === "books" ? (
                  <>
                    <Field
                      label="译者"
                      value={meta.translator}
                      onChange={(v) => patchMeta({ translator: v })}
                      placeholder="有则填写"
                    />
                    <Field
                      label="出版社"
                      value={meta.publisher}
                      onChange={(v) => patchMeta({ publisher: v })}
                      placeholder="有则填写"
                    />
                    <Field
                      label="ISBN"
                      value={meta.isbn}
                      onChange={(v) => patchMeta({ isbn: v })}
                      placeholder="有则填写"
                    />
                    <Field
                      label="字数"
                      value={meta.wordCount}
                      onChange={(v) => patchMeta({ wordCount: v })}
                      placeholder="如 12.4 万字"
                    />
                    <Field
                      label="开始阅读"
                      value={meta.readStart}
                      onChange={(v) => patchMeta({ readStart: v })}
                      placeholder="如 11.02"
                    />
                    <Field
                      label="读完日期"
                      value={meta.readEnd}
                      onChange={(v) => patchMeta({ readEnd: v })}
                      placeholder="如 11.20"
                    />
                    <Field
                      label="阅读时长"
                      value={meta.readDays}
                      onChange={(v) => patchMeta({ readDays: v })}
                      placeholder="如 18 天"
                    />
                  </>
                ) : (
                  <>
                    <Field
                      label="英文片名"
                      value={meta.titleEn}
                      onChange={(v) => patchMeta({ titleEn: v })}
                      placeholder="有则填写"
                    />
                    <Field
                      label="主演"
                      value={meta.cast}
                      onChange={(v) => patchMeta({ cast: v })}
                      placeholder="有则填写"
                    />
                    <Field
                      label="制片国家/地区"
                      value={meta.country}
                      onChange={(v) => patchMeta({ country: v })}
                      placeholder="如 日本"
                    />
                    <Field
                      label="类型"
                      value={meta.genre}
                      onChange={(v) => patchMeta({ genre: v })}
                      placeholder="如 剧情"
                    />
                    <Field
                      label="片长"
                      value={meta.runtime}
                      onChange={(v) => patchMeta({ runtime: v })}
                      placeholder="如 124 分钟"
                    />
                    <Field
                      label="观影日期"
                      value={meta.watchDate}
                      onChange={(v) => patchMeta({ watchDate: v })}
                      placeholder="如 11.20"
                    />
                  </>
                )}
              </div>
            </Section>

            {/* 评分展示 */}
            <Section title="RATING — 个人评分">
              <RatingInput
                value={single.work.rating}
                onChange={(value) =>
                  updateWork(singleCategory, single.work.id, { rating: value }, single.docKey)
                }
              />
              <p className="mt-2 text-[9px] leading-relaxed tracking-[0.04em] text-[#AAA295]">
                评分写入原月度记录，月度海报同步更新；未评分时海报显示「—」而不是满分。
              </p>
            </Section>

            {/* 清单序号：输入框默认回显自动计数，编辑后覆盖；清空（空字符串）恢复自动计数 */}
            <Section title="SERIAL — 清单序号">
              <div className="grid grid-cols-2 gap-2">
                <Field
                  label="年度"
                  value={meta.serialYear ?? String(defaultSerial.index).padStart(2, "0")}
                  onChange={(v) => patchMeta({ serialYear: v })}
                />
                <Field
                  label="累计"
                  value={meta.serialTotal ?? String(defaultSerial.allIndex).padStart(2, "0")}
                  onChange={(v) => patchMeta({ serialTotal: v })}
                />
              </div>
              <p className="mt-2 text-[9px] leading-relaxed tracking-[0.04em] text-[#AAA295]">
                展示在票根底部分隔线下方；输入框默认回显按月度记录自动计数的序号，编辑后覆盖默认值；清空某一项则海报不展示该项，两项都清空时整个序号区域不渲染。纯数字自动补齐两位（如 1 → 01）。
              </p>
            </Section>

            {/* 评论编辑：金句摘录与完整评价可同时填写、同时在海报上展示 */}
            <Section title="REVIEW — 书评 / 影评">
              <div className="mt-3 flex flex-col gap-3">
                <Field
                  label="QUOTE · 金句摘录（可留空，支持换行）"
                  value={meta.quote}
                  onChange={(v) => patchMeta({ quote: v })}
                  placeholder="书中 / 片中让你印象深刻的一句"
                  textarea
                />
                <Field
                  label="REVIEW · 完整评价（可留空，未填写时回显月度短评）"
                  value={meta.review ?? single.work.note}
                  onChange={(v) => patchMeta({ review: v })}
                  placeholder={single.work.note ? "已回显月度短评，可直接修改" : "想认真写点什么的话，写在这里"}
                  textarea
                />

                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <span className="w-8 flex-none text-[7.5px] tracking-[0.2em] text-[#B3AA9A]">
                      字号
                    </span>
                    <input
                      type="range"
                      min={0.8}
                      max={1.3}
                      step={0.05}
                      value={meta.reviewSize ?? 1}
                      onChange={(e) => patchMeta({ reviewSize: Number(e.target.value) })}
                      className="w-32 accent-[#252525]"
                    />
                    <span className="text-[10px] tabular-nums text-[#6F675A]">
                      {Math.round((meta.reviewSize ?? 1) * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="w-8 flex-none text-[7.5px] tracking-[0.2em] text-[#B3AA9A]">
                      对齐
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        patchMeta({ reviewAlign: (meta.reviewAlign ?? "left") === "left" ? "center" : "left" })
                      }
                      className="border border-[#D8D1C2] px-2 py-1 text-[10px] tracking-[0.1em] text-[#5B5548] transition-colors hover:border-[#252525] hover:text-[#252525]"
                    >
                      {(meta.reviewAlign ?? "left") === "left" ? "左对齐" : "居中"}
                    </button>
                  </div>
                </div>
              </div>
            </Section>

          </>
        ) : (
          <Section title="WORK — 选择作品">
            <p className="mt-2 text-[10.5px] leading-relaxed tracking-[0.04em] text-[#AAA295]">
              先在上方选择一本书或一部电影，然后再选择模板、配色并补充书评 / 影评。
            </p>
          </Section>
        )}

        <div className="px-6 py-5">
          <p className="text-[9.5px] leading-relaxed tracking-[0.06em] text-[#B3AA9A]">
            所有内容只展示你填写过的信息，不会编造出版社、评分或评价；导出为高清 PNG，尺寸随当前排版与内容自动适配。
          </p>
        </div>
      </div>
    </div>
  );
}
