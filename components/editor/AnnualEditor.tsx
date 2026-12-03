"use client";

import { useState } from "react";
import { useJournalStore } from "@/store/useJournalStore";
import { cn } from "@/lib/utils";
import type { Category } from "@/lib/types";

const CATEGORIES: Category[] = ["books", "films", "music"];
const CATEGORY_CN: Record<Category, string> = { books: "书籍", films: "电影", music: "音乐" };

export function AnnualEditor() {
  const docs = useJournalStore((s) => s.docs);
  const annualYear = useJournalStore((s) => s.annualYear);
  const periodMode = useJournalStore((s) => s.periodMode);
  const setAnnualYear = useJournalStore((s) => s.setAnnualYear);
  const annualMetas = useJournalStore((s) => s.annualMetas);
  const setAnnualMeta = useJournalStore((s) => s.setAnnualMeta);
  const design = useJournalStore((s) => s.design);
  const setDesign = useJournalStore((s) => s.setDesign);

  const meta = annualMetas[String(annualYear)] ?? {
    theme: "",
    summary: "",
    favorite: "",
    keywords: [],
    quote: "",
  };

  const yearOptions = Array.from(
    new Set([...Object.keys(docs).map((k) => Number(k.split("-")[0])), annualYear]),
  ).sort((a, b) => b - a);

  // 年度三个模板的候选 design
  const TEMPLATE_OPTIONS = [
    { id: "annual_review", label: "年度书影音回顾", hint: "综合封面墙 + 大字数据" },
    { id: "reading_year", label: "年度阅读报告", hint: "书籍封面墙 + 精选封面墙" },
    { id: "watching_year", label: "年度观影报告", hint: "电影海报墙 + 精选海报墙" },
  ] as const;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto">
      {/* 年份选择 */}
      <div className="border-b border-[#DDD7CB] px-5 py-4">
        <div className="mb-2 text-[7px] tracking-[0.24em] text-[#B3AA9A]">YEAR · 年份</div>
        <div className="flex flex-wrap gap-2">
          {yearOptions.map((y) => (
            <button
              key={y}
              type="button"
              onClick={() => {
                setAnnualYear(y);
                // 切换到年度时自动切 periodMode
                if (periodMode !== "year") useJournalStore.getState().setPeriodMode("year");
              }}
              className={cn(
                "h-7 border px-3 text-[10px] tracking-[0.12em] transition-colors",
                y === annualYear
                  ? "border-[#252525] bg-[#252525] text-[#F5F3EE]"
                  : "border-[#D8D1C2] text-[#8C8577] hover:border-[#B9AC94] hover:text-[#252525]",
              )}
            >
              {y}
            </button>
          ))}
        </div>
      </div>

      {/* 年度模板选择 */}
      <div className="border-b border-[#DDD7CB] px-5 py-4">
        <div className="mb-2 text-[7px] tracking-[0.24em] text-[#B3AA9A]">ANNUAL TEMPLATE · 年度海报</div>
        <div className="flex flex-col gap-2">
          {TEMPLATE_OPTIONS.map((opt) => {
            const active = design.template === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDesign({ template: opt.id as any, layout: "a" })}
                className={cn(
                  "flex items-center justify-between border px-3 py-2 text-left transition-colors",
                  active
                    ? "border-[#252525] bg-[#252525]/5"
                    : "border-[#D8D1C2] hover:border-[#B9AC94]",
                )}
              >
                <span className="text-[11px] tracking-[0.14em] text-[#252525]">
                  {opt.label}
                </span>
                <span className="text-[9px] text-[#9A9282]">{opt.hint}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 年度主题 / 关键词 / 总结 */}
      <div className="flex flex-col gap-4 px-5 py-4">
        <Section title="THEME · 年度主题">
          <input
            type="text"
            value={meta.theme}
            onChange={(e) => setAnnualMeta({ theme: e.target.value })}
            placeholder="一句话描述这一年"
            className="w-full border border-[#D8D1C2] bg-transparent px-2 py-1.5 text-[12px] tracking-[0.12em] text-[#252525] outline-none focus:border-[#252525]"
          />
        </Section>

        <Section title="KEYWORDS · 关键词">
          <KeywordInput
            keywords={meta.keywords}
            onChange={(kw) => setAnnualMeta({ keywords: kw })}
          />
        </Section>

        <Section title="SUMMARY · 年度总结">
          <textarea
            value={meta.summary}
            onChange={(e) => setAnnualMeta({ summary: e.target.value })}
            placeholder="这一年你觉得怎么样？"
            rows={4}
            className="w-full resize-none border border-[#D8D1C2] bg-transparent px-2 py-1.5 text-[12px] leading-relaxed text-[#252525] outline-none focus:border-[#252525]"
          />
        </Section>

        <Section title="QUOTE · 年度摘录">
          <input
            type="text"
            value={meta.quote}
            onChange={(e) => setAnnualMeta({ quote: e.target.value })}
            placeholder="让你印象深刻的一句话"
            className="w-full border border-[#D8D1C2] bg-transparent px-2 py-1.5 text-[12px] tracking-[0.08em] text-[#252525] outline-none focus:border-[#252525]"
          />
        </Section>

        <Section title="FAVORITE · 年度最爱作品">
          <input
            type="text"
            value={meta.favorite}
            onChange={(e) => setAnnualMeta({ favorite: e.target.value })}
            placeholder="比如：《看不见的城市》"
            className="w-full border border-[#D8D1C2] bg-transparent px-2 py-1.5 text-[12px] tracking-[0.08em] text-[#252525] outline-none focus:border-[#252525]"
          />
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 text-[7px] tracking-[0.24em] text-[#B3AA9A]">{title}</div>
      {children}
    </div>
  );
}

function KeywordInput({
  keywords,
  onChange,
}: {
  keywords: string[];
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState("");
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-2">
        {keywords.map((k) => (
          <span
            key={k}
            className="inline-flex items-center gap-1 border border-[#252525] px-2 py-0.5 text-[10px] tracking-[0.1em] text-[#252525]"
          >
            {k}
            <button
              type="button"
              onClick={() => onChange(keywords.filter((x) => x !== k))}
              className="text-[#9A9282] hover:text-[#252525]"
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && draft.trim()) {
              onChange([...keywords, draft.trim()]);
              setDraft("");
            }
          }}
          placeholder="输入后按回车添加"
          className="flex-1 border border-[#D8D1C2] bg-transparent px-2 py-1.5 text-[12px] tracking-[0.1em] text-[#252525] outline-none focus:border-[#252525]"
        />
      </div>
    </div>
  );
}
