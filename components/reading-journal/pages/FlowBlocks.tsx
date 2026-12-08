import { useState } from "react";
import type { JournalBook } from "@/lib/reading-journal/types";
import type { MarkerId } from "@/lib/reading-journal/markers";
import { cleanRichText } from "@/lib/reading-journal/text";
import { StarRating } from "../StarRating";
import { MarkerIcon, markerTextStyle } from "../MarkerIcon";
import { ACCENT, HAND, INK, LINE, SANS_EN, SOFT } from "./shared";

/**
 * 流式内容块（参考手写笔记排版形式）：
 * - InfoHeader  封面左上 + 书名/作者居右 + 日期 + 金色星级（手账首页顶部）
 * - IntroBlock  简介段落（次要色，章首带分割线+小标）
 * - NoteBlock   书摘段落（带可配置标识），想法以次要色缀于下方
 * - ReviewBlock 墨色书评正文（与书摘同色），章首带分割线+小标
 */

/** 分节标题：墨绿分割线 + 小节小标（简介/书摘/书评三段样式完全一致） */
function SectionStart({ label }: { label: string }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ height: 1.5, background: "rgba(62,95,85,.45)", marginBottom: 12 }} />
      <div style={{ fontSize: 10, letterSpacing: ".24em", color: ACCENT, fontFamily: SANS_EN }}>{label}</div>
    </div>
  );
}

function shortDate(s: string): string {
  if (!s) return "";
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
}

/** 信息头：封面左上 + 右侧豆瓣式信息块（大标题 + 虚线 + 作者/出版社/日期/评分，全部左对齐）；
 * 有豆瓣链接时在书名后缀「在豆瓣查看」小链接；与上一本书内容同页时（divider）顶部加分隔线 */
export function InfoHeader({ book, divider }: { book: JournalBook; divider?: boolean }) {
  const date = shortDate(book.finishDate || book.startDate);
  const dateLabel = book.finishDate ? "读完日期" : "开始日期";

  return (
    <div>
      {divider && <div style={{ height: 1.5, background: "rgba(62,95,85,.45)", marginBottom: 24 }} />}
      <div style={{ display: "flex", gap: 22, alignItems: "flex-start" }}>
        {/* 封面：左上，保持原始比例 */}
      <div
        style={{
          flexShrink: 0,
          width: 118,
          height: 168,
          boxShadow: "0 10px 24px rgba(37,42,43,.12), 0 2px 6px rgba(37,42,43,.06)",
          overflow: "hidden",
          background: "#EEF0EF",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {book.coverUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <CoverImg src={book.coverUrl} alt={book.title} />
        ) : (
          <span style={{ fontSize: 14, color: SOFT, textAlign: "center", lineHeight: 1.6 }}>{book.title}</span>
        )}
      </div>

      {/* 右侧：参考图的左对齐信息块 */}
      <div style={{ flex: 1, minWidth: 0, paddingTop: 2 }}>
        <h1
          style={{
            margin: 0,
            fontFamily: HAND,
            fontSize: 25,
            fontWeight: 600,
            lineHeight: 1.4,
            letterSpacing: ".02em",
            wordBreak: "break-all",
            color: INK,
          }}
        >
          {book.title}
          {book.doubanUrl && (
            <a
              href={book.doubanUrl}
              target="_blank"
              rel="noreferrer"
              title="在豆瓣查看这本书"
              style={{
                marginLeft: 10,
                fontFamily: HAND,
                fontSize: 13,
                fontWeight: 400,
                letterSpacing: ".05em",
                color: ACCENT,
                textDecoration: "underline",
                textDecorationColor: "rgba(62,95,85,.35)",
                textUnderlineOffset: 3,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              在豆瓣查看 ↗
            </a>
          )}
        </h1>
        <div style={{ borderBottom: "1.5px dashed rgba(37,42,43,.32)", margin: "12px 0 6px" }} />
        {book.author && <InfoLine>{book.author} 著</InfoLine>}
        {book.publisher && <InfoLine>{book.publisher} 出版</InfoLine>}
        {date && (
          <InfoLine>
            <b style={labelStyle}>{dateLabel}：</b>
            {date}
          </InfoLine>
        )}
        {book.rating != null && (
          <InfoLine>
            <b style={labelStyle}>评分：</b>
            <StarRating rating={book.rating} size={16} />
          </InfoLine>
        )}
      </div>
      </div>
    </div>
  );
}

/** 信息行：手写体、充足行距 */
function InfoLine({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        fontFamily: HAND,
        fontSize: 15,
        lineHeight: 2.1,
        letterSpacing: ".04em",
        color: "#3D4446",
        display: "flex",
        alignItems: "center",
        gap: 2,
      }}
    >
      {children}
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  fontWeight: 700,
  color: INK,
  marginRight: 2,
};

/**
 * 封面图：referrerPolicy 关闭 Referer 以绕过图床防盗链；
 * 加载失败时退回书名占位（语雀 CDN 链接过期等情况）。
 */
function CoverImg({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <span style={{ fontSize: 14, color: SOFT, textAlign: "center", lineHeight: 1.6 }}>{alt}</span>;
  }
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      style={{ width: "100%", height: "100%", objectFit: "cover" }}
    />
  );
}

/** 「续上页」标记：只渲染在真实跨页断点的续排块顶部 */
function ContinueMarker() {
  return (
    <div style={{ marginBottom: 6, fontSize: 10, letterSpacing: ".3em", color: SOFT, textAlign: "right" }}>
      · 续上页 ·
    </div>
  );
}

/** 简介块：次要色段落，章首带分割线 + 小标；跨页续排带「续上页」标记 */
export function IntroBlock({
  text,
  chunkIndex,
  sectionStart,
  pageBreakBefore,
  highlight,
}: {
  text: string;
  chunkIndex: number;
  sectionStart?: boolean;
  pageBreakBefore?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className={highlight ? "rj-flash" : undefined}>
      {sectionStart && <SectionStart label="ABOUT · 简介" />}
      {chunkIndex > 0 && pageBreakBefore && <ContinueMarker />}
      <p
        style={{
          margin: 0,
          fontFamily: HAND,
          fontSize: 13.5,
          lineHeight: 2,
          letterSpacing: ".05em",
          textAlign: "justify",
          color: "#5C666B",
          whiteSpace: "pre-line",
        }}
      >
        {cleanRichText(text)}
      </p>
    </div>
  );
}

/**
 * 书摘块（跨页拆分渲染）：
 * - 书摘片段：quoteFirst 带「书摘标识」（样式可配置），quoteLast 缀原书页码，真实翻页处的续排片段带「续上页」标记
 * - 想法卡片（thought）：浅底卡片 + 墨绿左竖线，按行跨页拆分，首片段带「想法标识」
 * 首条带分割线 + 小标（标题旁展示书摘总数量）。
 */
export function NoteBlock({
  text,
  quoteFirst,
  quoteLast,
  thought,
  thoughtFirst,
  pageBreakBefore,
  pageNumber,
  sectionStart,
  noteCount,
  highlight,
  quoteMarker = "badge",
  thoughtMarker = "badge",
  quoteGlyphChar,
  thoughtGlyphChar,
  quoteMarkerColor,
  thoughtMarkerColor,
}: {
  text: string;
  quoteFirst?: boolean;
  quoteLast?: boolean;
  thought?: boolean;
  thoughtFirst?: boolean;
  pageBreakBefore?: boolean;
  pageNumber?: number | null;
  sectionStart?: boolean;
  noteCount?: number;
  highlight?: boolean;
  /** 书摘前标识样式（应用级配置，与导出共用） */
  quoteMarker?: MarkerId;
  /** 想法前标识样式 */
  thoughtMarker?: MarkerId;
  /** 经典符号方案下书摘位置的自选符号 */
  quoteGlyphChar?: string;
  /** 经典符号方案下想法位置的自选符号 */
  thoughtGlyphChar?: string;
  /** 书摘标识自选颜色（缺省墨绿） */
  quoteMarkerColor?: string;
  /** 想法标识自选颜色（缺省墨绿） */
  thoughtMarkerColor?: string;
}) {
  return (
    <div className={highlight ? "rj-flash" : undefined}>
      {sectionStart && <SectionStart label={`NOTES · 书摘（${noteCount ?? 0}）`} />}

      {thought ? (
        /* 想法卡片片段：每片段独立成卡（跨页拆分），首片段带 ✍️ */
        <>
          {!thoughtFirst && pageBreakBefore && <ContinueMarker />}
          <div
            style={{
              padding: "12px 16px 12px 14px",
              background: "rgba(62,95,85,.06)",
              borderLeft: "3px solid rgba(62,95,85,.55)",
              borderRadius: "0 2px 2px 0",
            }}
          >
            <p
              style={{
                margin: 0,
                fontFamily: HAND,
                fontSize: 14,
                lineHeight: 1.9,
                letterSpacing: ".05em",
                color: ACCENT,
                whiteSpace: "pre-line",
                textAlign: "justify",
                ...markerTextStyle(thoughtMarker, thoughtMarkerColor),
              }}
            >
              {thoughtFirst && (
                <MarkerIcon id={thoughtMarker} kind="thought" glyphChar={thoughtGlyphChar} color={thoughtMarkerColor} />
              )}
              {text}
            </p>
          </div>
        </>
      ) : (
        <>
          {!quoteFirst && pageBreakBefore && <ContinueMarker />}
          <p
            style={{
              margin: 0,
              fontFamily: HAND,
              fontSize: 15.5,
              lineHeight: 1.95,
              letterSpacing: ".05em",
              color: INK,
              whiteSpace: "pre-line",
              textAlign: "justify",
              ...markerTextStyle(quoteMarker, quoteMarkerColor),
            }}
          >
            {quoteFirst && (
              <MarkerIcon id={quoteMarker} kind="quote" glyphChar={quoteGlyphChar} color={quoteMarkerColor} />
            )}
            {text}
            {quoteLast && pageNumber != null && (
              <span
                style={{
                  fontSize: 11,
                  color: SOFT,
                  letterSpacing: ".06em",
                  marginLeft: 8,
                  whiteSpace: "nowrap",
                  fontFamily: SANS_EN,
                  /* 页码不随样式类标识继承斜体/加粗/下划线 */
                  fontStyle: "normal",
                  fontWeight: 400,
                  textDecoration: "none",
                }}
              >
                （P.{pageNumber}）
              </span>
            )}
          </p>
        </>
      )}
    </div>
  );
}

/** 书评块：章首带分割线 + 小标，正文深蓝手写体；末块带 END 装饰 */
export function ReviewBlock({
  text,
  chunkIndex,
  last,
  highlight,
  sectionStart,
  pageBreakBefore,
}: {
  text: string;
  chunkIndex: number;
  last?: boolean;
  highlight?: boolean;
  sectionStart?: boolean;
  pageBreakBefore?: boolean;
}) {
  return (
    <div className={highlight ? "rj-flash" : undefined}>
      {sectionStart && <SectionStart label="REVIEW · 书评" />}
      {chunkIndex > 0 && pageBreakBefore && <ContinueMarker />}
      <p
        style={{
          margin: 0,
          fontFamily: HAND,
          fontSize: 16,
          lineHeight: 2,
          letterSpacing: ".05em",
          color: "#2E5674",
          whiteSpace: "pre-line",
          textAlign: "justify",
        }}
      >
        {cleanRichText(text)}
      </p>
      {last && (
        <div style={{ marginTop: 24, display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
          <span style={{ width: 36, height: 1, background: LINE }} />
          <span style={{ color: SOFT, fontSize: 10, letterSpacing: ".4em", fontFamily: SANS_EN }}>END</span>
          <span style={{ width: 36, height: 1, background: LINE }} />
        </div>
      )}
    </div>
  );
}
