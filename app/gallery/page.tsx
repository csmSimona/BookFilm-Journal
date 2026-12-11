"use client";

import Link from "next/link";
import { Poster } from "@/components/poster/Poster";
import { SinglePoster } from "@/components/poster/single/SinglePoster";
import { cloneDefaultDoc } from "@/lib/demo-data";
import { buildPeriodInfo, buildYearPeriod } from "@/lib/period";
import { PALETTES, MAIN_THEMES, CLASSIC_THEMES } from "@/lib/theme";
import { SINGLE_BOOK_TEMPLATES, SINGLE_FILM_TEMPLATES } from "@/lib/palettes";
import type { JournalDesign, PaletteId, SingleWorkMeta } from "@/lib/types";

/**
 * 主题视觉验收页（/gallery）：
 * 月度海报 + 三种年度海报，每张都在 8 套主题下的真实渲染效果。
 * 仅用于浏览验收，不影响工作台数据。
 */

const SCALE = 0.17;

const SECTIONS: {
  template: JournalDesign["template"];
  title: string;
  cn: string;
  kind: "month" | "year";
}[] = [
  {
    template: "edition",
    title: "月度海报 · CLASSIC EDITION",
    cn: "月度书影音记录 — 每个月份可独立选择主题",
    kind: "month",
  },
  {
    template: "annual_review",
    title: "年度综合海报 · ANNUAL CULTURE REVIEW",
    cn: "年度书影音综合回顾",
    kind: "year",
  },
  {
    template: "reading_year",
    title: "年度阅读海报 · THE READING YEAR",
    cn: "年度阅读报告",
    kind: "year",
  },
  {
    template: "watching_year",
    title: "年度观影海报 · THE WATCHING YEAR",
    cn: "年度观影报告",
    kind: "year",
  },
];

export default function GalleryPage() {
  const doc = cloneDefaultDoc();
  const monthPeriod = buildPeriodInfo("month", [`${doc.year}-${String(doc.month).padStart(2, "0")}`]);
  const yearPeriod = buildYearPeriod(doc.year);

  return (
    <main className="mx-auto max-w-[1440px] px-6 py-10 lg:px-10">
      <header className="border-b border-[#DDD7CB] pb-6">
        <div className="u-label text-[8px]!">THEME GALLERY — 主题视觉验收</div>
        <h1 className="mt-2 font-serif text-[26px] tracking-[0.08em] text-[#252525]">
          全局主题配色系统 · 8 套主题真实海报预览
        </h1>
        <p className="mt-3 max-w-[720px] text-[12px] leading-relaxed text-[#5B5548]">
          以下每张海报均由工作台同款模板与示例数据实时渲染，配色全部来自统一的 Theme 系统。
          月度海报与三张年度海报互不影响；在工作台中通过「主题」入口即可一键切换并按月 / 按年独立保存。
        </p>
        <Link
          href="/workbench"
          className="mt-4 inline-block border border-[#D8D1C2] px-3 py-1.5 text-[10px] tracking-[0.14em] text-[#5B5548] transition-colors hover:border-[#B9AC94] hover:text-[#252525]"
        >
          ← 返回工作台
        </Link>
      </header>

      {SECTIONS.map((section) => {
        const period = section.kind === "month" ? monthPeriod : yearPeriod;
        return (
          <section key={section.template} className="mt-10">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E8E3D8] pb-3">
              <h2 className="font-cn text-[16px] tracking-[0.12em] text-[#252525]">{section.title}</h2>
              <span className="text-[10px] tracking-[0.08em] text-[#AAA295]">{section.cn}</span>
            </div>
            {[{ label: "主题配色 · THEMES", items: MAIN_THEMES }, { label: "经典配色 · CLASSIC", items: CLASSIC_THEMES }].map(
              (group) => (
                <div key={group.label} className="mt-6">
                  <div className="text-[8px] tracking-[0.2em] text-[#B3AA9A]">{group.label}</div>
                  <div className="mt-3 grid grid-cols-2 justify-items-center gap-x-4 gap-y-7 sm:grid-cols-4 xl:grid-cols-8">
                    {group.items.map((theme) => {
                      const design: JournalDesign = {
                        template: section.template,
                        palette: theme.id as PaletteId,
                        layout: "a",
                      };
                      return (
                        <figure key={theme.id} className="flex flex-col items-center">
                          <div
                            className="relative overflow-hidden shadow-[0_14px_34px_-18px_rgba(37,37,37,0.4)] ring-1 ring-black/5"
                            style={{
                              width: Math.round(1242 * SCALE),
                              height: Math.round(1660 * SCALE),
                            }}
                          >
                            <div
                              style={{
                                width: 1242,
                                height: 1660,
                                transform: `scale(${SCALE})`,
                                transformOrigin: "top left",
                              }}
                            >
                              <Poster doc={doc} design={design} palette={PALETTES[theme.id]} period={period} />
                            </div>
                          </div>
                          <figcaption className="mt-2.5 text-center">
                            <div className="text-[11px] tracking-[0.1em] text-[#252525]">
                              {theme.name}
                            </div>
                            <div className="mt-0.5 text-[7.5px] tracking-[0.16em] text-[#AAA295]">
                              {theme.latinName} — {theme.description}
                            </div>
                          </figcaption>
                        </figure>
                      );
                    })}
                  </div>
                </div>
              ),
            )}
          </section>
        );
      })}

      <SingleGallerySection />

      <footer className="mt-14 border-t border-[#E8E3D8] pt-5 text-[9.5px] leading-relaxed tracking-[0.06em] text-[#B3AA9A]">
        示例数据渲染 · 月度 CLASSIC EDITION（layout a）与年度三张海报（layout a）· 导出 PNG 与预览使用同一主题配置
      </footer>
    </main>
  );
}

/** 单本作品海报示例元数据（仅验收页演示用，真实数据在工作台中按作品填写）。 */
const DEMO_BOOK_META: SingleWorkMeta = {
  template: "book_ticket",
  translator: "张宓",
  publisher: "译林出版社",
  wordCount: "10.5 万字",
  readStart: "11.02",
  readEnd: "11.18",
  readDays: "17 天",
  quote: "每一座城市都是欲望的另一种写法。",
  reviewMode: "quote",
  signature: "阿蒙的收藏",
};

const DEMO_FILM_META: SingleWorkMeta = {
  template: "film_ticket",
  titleEn: "Perfect Days",
  cast: "役所广司",
  country: "德国 / 日本",
  genre: "剧情",
  runtime: "124 分钟",
  watchDate: "11.09",
  quote: "下次是下次，现在是现在。",
  reviewMode: "quote",
  signature: "阿蒙的收藏",
};

/** 单本作品海报板块：书籍 5 套 + 电影 5 套 × 两套主题的真实渲染。 */
function SingleGallerySection() {
  const doc = cloneDefaultDoc();
  const book = doc.books.find((w) => w.id === "book-02") ?? doc.books[0];
  const film = doc.films.find((w) => w.id === "film-01") ?? doc.films[0];
  const themes = [PALETTES["mist-forest"], PALETTES["cobalt"]];

  const groups = [
    { label: "单本书籍海报 · BOOK POSTERS", templates: SINGLE_BOOK_TEMPLATES, work: book, meta: DEMO_BOOK_META },
    { label: "单部电影海报 · FILM POSTERS", templates: SINGLE_FILM_TEMPLATES, work: film, meta: DEMO_FILM_META },
  ];

  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E8E3D8] pb-3">
        <h2 className="font-cn text-[16px] tracking-[0.12em] text-[#252525]">
          单本作品海报 · SINGLE WORK POSTERS
        </h2>
        <span className="text-[10px] tracking-[0.08em] text-[#AAA295]">
          书籍 / 电影各 5 套模板 × 2 套主题示例 — 工作台中可换用全部 14 套主题
        </span>
      </div>
      {groups.map((group) => (
        <div key={group.label} className="mt-6">
          <div className="text-[8px] tracking-[0.2em] text-[#B3AA9A]">{group.label}</div>
          <div className="mt-3 grid grid-cols-2 justify-items-center gap-x-4 gap-y-7 sm:grid-cols-4 xl:grid-cols-8">
            {group.templates.map((tpl) =>
              themes.map((palette) => (
                <figure
                  key={`${tpl.id}-${palette.id}`}
                  className="flex flex-col items-center"
                >
                  <div
                    className="relative overflow-hidden shadow-[0_14px_34px_-18px_rgba(37,37,37,0.4)] ring-1 ring-black/5"
                    style={{
                      width: Math.round(1242 * SCALE),
                      height: Math.round(1660 * SCALE),
                    }}
                  >
                    <div
                      style={{
                        width: 1242,
                        height: 1660,
                        transform: `scale(${SCALE})`,
                        transformOrigin: "top left",
                      }}
                    >
                      <SinglePoster
                        template={tpl.id}
                        work={group.work}
                        meta={group.meta}
                        palette={palette}
                      />
                    </div>
                  </div>
                  <figcaption className="mt-2.5 text-center">
                    <div className="text-[10.5px] tracking-[0.08em] text-[#252525]">
                      {tpl.name} · {tpl.cn}
                    </div>
                    <div className="mt-0.5 text-[7.5px] tracking-[0.14em] text-[#AAA295]">
                      {palette.latinName}
                    </div>
                  </figcaption>
                </figure>
              )),
            )}
          </div>
        </div>
      ))}
    </section>
  );
}
