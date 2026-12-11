import Link from "next/link";

/**
 * 首页：项目介绍 + 功能入口。
 * 视觉沿用站内 Editorial 风格——米色纸感基底、衬线中文标题、暖棕强调色。
 */
export default function Home() {
  return (
    <main className="min-h-dvh bg-[#F5F3EE] text-[#252525]">
      {/* ── 顶部品牌 ── */}
      <header className="border-b border-[#DDD7CB] bg-[#F5F3EE] px-6 py-14 lg:px-10 lg:py-20">
        <div className="mx-auto max-w-[1080px]">
          <div className="flex items-center gap-3">
            <span className="h-[7px] w-[7px] bg-[#8A6544]" />
            <span className="text-[10px] tracking-[0.3em] text-[#8C8577]">
              BOOKFILM JOURNAL
            </span>
          </div>
          <h1 className="mt-5 font-serif text-[44px] leading-tight tracking-[0.16em] lg:text-[64px]">
            书影志
          </h1>
          <p className="mt-5 max-w-[620px] text-[13.5px] leading-loose tracking-[0.04em] text-[#5B5548]">
            把读过的书、看过的电影、听过的音乐，做成值得保存的东西——
            一张月度杂志海报、一张单本作品的海报、一本可以翻页的阅读手账。
            所有数据保存在你自己的浏览器里，无需登录，不上传服务器。
          </p>
        </div>
      </header>

      {/* ── 功能入口 ── */}
      <section className="mx-auto max-w-[1080px] px-6 py-14 lg:px-10">
        <div className="u-label text-[9px]!">FEATURES — 功能入口</div>
        <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-3">
          <EntryCard
            href="/workbench"
            index="01"
            title="月度海报"
            en="MONTHLY POSTER"
            desc="每月的书影音整理成一张 1242 × 1660 杂志风海报。11 套独立版式模板 × 6 套配色 × 4 种拼图布局，支持季度、多月份与年度回顾，另可为单本作品单独生成海报。一键导出高清 PNG。"
            tags={["11 套模板", "年度回顾", "单本海报", "高清 PNG"]}
          />
          <EntryCard
            href="/reading-journal"
            index="02"
            title="阅读手账"
            en="READING JOURNAL"
            desc="像翻一本真的笔记本：书目、书摘、想法按读完时间装订成册，支持目录跳转、全文搜索、排序切换与四种翻页效果。可导出 EPUB（含独立封面）与单文件 HTML。"
            tags={["翻页装订", "书摘想法", "EPUB / HTML", "微信读书导入"]}
          />
          <EntryCard
            href="/gallery"
            index="03"
            title="主题画廊"
            en="THEME GALLERY"
            desc="全部海报模板与配色的真实渲染预览：11 套模板 × 主题与经典两套配色系，一张页面对比所有组合的实际效果，选风格前先逛一逛。"
            tags={["模板总览", "配色对比", "真实渲染"]}
          />
        </div>
      </section>

      {/* ── 能力亮点 ── */}
      <section className="mx-auto max-w-[1080px] px-6 pb-16 lg:px-10">
        <div className="u-label text-[9px]!">CAPABILITIES — 数据能力</div>
        <div className="mt-7 grid grid-cols-1 gap-x-10 gap-y-7 border-t border-[#E8E3D8] pt-8 md:grid-cols-3">
          <Capability
            title="多种方式导入"
            lines={[
              "语雀多维表格 .laketable / .xlsx（阅读 · 观影模板可下载）",
              "微信读书官方 API 在线拉取：完读书目、划线、想法、书评",
              "阅读手账 Excel / JSON 模板；重复书目自动合并信息",
            ]}
          />
          <Capability
            title="多种格式导出"
            lines={[
              "海报 PNG（1242 × 1660 高清）",
              "阅读手账 EPUB（Canvas 生成独立封面）/ 单文件 HTML（目录 · 搜索 · 字体切换）",
              "数据 Excel / JSON 往返（与导入模板同构）",
            ]}
          />
          <Capability
            title="本地与隐私"
            lines={[
              "全部数据保存在浏览器 IndexedDB / localStorage",
              "无需登录注册，不上传任何服务器",
              "导入数据面板可一键清除全部数据",
            ]}
          />
        </div>
      </section>

      <footer className="border-t border-[#DDD7CB] px-6 py-8 lg:px-10">
        <div className="mx-auto flex max-w-[1080px] flex-wrap items-center justify-between gap-3">
          <span className="text-[10px] tracking-[0.2em] text-[#AAA295]">
            书影志 · BOOKFILM JOURNAL
          </span>
          <span className="text-[10px] tracking-[0.08em] text-[#AAA295]">
            Next.js · React · 本地优先
          </span>
        </div>
      </footer>
    </main>
  );
}

/** 功能入口卡片：编号 + 标题 + 描述 + 标签，hover 时边框与标题变强调色 */
function EntryCard({
  href,
  index,
  title,
  en,
  desc,
  tags,
}: {
  href: string;
  index: string;
  title: string;
  en: string;
  desc: string;
  tags: string[];
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col border border-[#DDD7CB] bg-[#FBF9F4] p-7 transition-colors hover:border-[#8A6544]"
    >
      <div className="flex items-baseline justify-between">
        <span className="text-[26px] tracking-[0.1em] text-[#D8D1C2] transition-colors group-hover:text-[#8A6544]">
          {index}
        </span>
        <span className="text-[9px] tracking-[0.24em] text-[#AAA295]">{en}</span>
      </div>
      <h2 className="mt-4 font-serif text-[22px] tracking-[0.14em] text-[#252525] transition-colors group-hover:text-[#8A6544]">
        {title}
      </h2>
      <p className="mt-3 flex-1 text-[12px] leading-relaxed tracking-[0.03em] text-[#5B5548]">
        {desc}
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        {tags.map((t) => (
          <span
            key={t}
            className="border border-[#E8E3D8] px-2 py-1 text-[9.5px] tracking-[0.08em] text-[#8C8577]"
          >
            {t}
          </span>
        ))}
      </div>
      <span className="mt-6 text-[11px] tracking-[0.18em] text-[#8A6544]">
        进入 →
      </span>
    </Link>
  );
}

/** 能力说明块：小标题 + 要点列表 */
function Capability({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div>
      <h3 className="font-serif text-[15px] tracking-[0.14em] text-[#252525]">{title}</h3>
      <ul className="mt-3 space-y-2">
        {lines.map((l) => (
          <li
            key={l}
            className="flex gap-2 text-[11.5px] leading-relaxed tracking-[0.03em] text-[#5B5548]"
          >
            <span className="mt-[7px] h-[4px] w-[4px] shrink-0 bg-[#C4B49A]" />
            <span>{l}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
