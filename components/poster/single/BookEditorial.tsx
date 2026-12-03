"use client";

import { collectionNoOf } from "@/store/useJournalStore";
import {
  CN_SANS,
  CN_SERIF,
  HairRule,
  MetaRow,
  RatingBlock,
  ReviewText,
  SERIF,
  SingleFrame,
  SingleImage,
  SinglePosterProps,
  microLabel,
} from "./shared";

/**
 * 模板 02 · EDITORIAL（独立杂志版）
 * 现代独立文化杂志：大字号书名 + 大面积封面 + 杂志式书评排版。
 */
export function BookEditorial({ work, meta, palette: p }: SinglePosterProps) {
  const no = meta.collectionNo || collectionNoOf(work.id);
  const dateText = meta.readEnd || meta.readStart || "";
  const rating = work.rating;

  return (
    <SingleFrame p={p}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: "62px 70px 48px",
          display: "flex",
          flexDirection: "column",
          boxSizing: "border-box",
        }}
      >
        {/* 刊头 */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ width: 30, height: 9, background: p.accent, display: "block" }} />
            <span style={microLabel(p, { fontSize: 10, letterSpacing: "0.3em" })}>
              INDEPENDENT READING JOURNAL
            </span>
          </div>
          <span style={microLabel(p, { fontSize: 9 })}>{dateText || "SPECIAL EDITION"}</span>
        </div>

        <HairRule p={p} style={{ marginTop: 16 }} />

        {/* 大字号书名 */}
        <div
          style={{
            fontFamily: CN_SERIF,
            fontSize: 62,
            fontWeight: 600,
            lineHeight: 1.18,
            color: p.textPrimary,
            marginTop: 30,
            letterSpacing: "0.01em",
            wordBreak: "break-all",
          }}
        >
          {work.title || "未命名"}
        </div>
        <div
          style={{
            fontFamily: CN_SANS,
            fontSize: 15,
            color: p.textSecondary,
            marginTop: 12,
            letterSpacing: "0.1em",
          }}
        >
          {[work.creator, meta.publisher, work.year].filter(Boolean).join(" · ") || "—"}
        </div>

        {/* 封面 + 评分/信息 */}
        <div style={{ display: "flex", gap: 44, marginTop: 32 }}>
          <SingleImage
            work={work}
            p={p}
            ratio={0.72}
            fit="cover"
            label="BOOK COVER"
            style={{ width: 470, flex: "none" }}
          />
          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
            <div style={microLabel(p, { fontSize: 9, color: p.accent })}>MY RATING · 个人评分</div>
            <div
              style={{
                fontFamily: SERIF,
                fontSize: 74,
                fontWeight: 600,
                lineHeight: 1,
                color: p.textPrimary,
                marginTop: 10,
                letterSpacing: "-0.02em",
              }}
            >
              {rating === undefined ? "—" : Number.isInteger(rating) ? rating.toFixed(1) : String(rating)}
            </div>
            <div style={{ marginTop: 12 }}>
              <RatingBlock value={rating} p={p} starSize={18} numeric={false} />
            </div>

            <HairRule p={p} style={{ marginTop: 24 }} />

            <div style={{ marginTop: 20, display: "grid", gap: 8 }}>
              <MetaRow label="译者" value={meta.translator} p={p} />
              <MetaRow label="出版社" value={meta.publisher} p={p} />
              <MetaRow label="ISBN" value={meta.isbn} p={p} />
              <MetaRow label="字数" value={meta.wordCount} p={p} />
              <MetaRow
                label="阅读日期"
                value={[meta.readStart, meta.readEnd].filter(Boolean).join(" – ")}
                p={p}
              />
              <MetaRow label="阅读时长" value={meta.readDays} p={p} />
            </div>
          </div>
        </div>

        <div style={{ flex: 1 }} />

        {/* 杂志式书评 */}
        <div style={{ borderTop: `2px solid ${p.textPrimary}`, paddingTop: 18 }}>
          <div style={microLabel(p, { fontSize: 9, color: p.accent, marginBottom: 12 })}>
            REVIEW · 书评
          </div>
          <ReviewText meta={meta} work={work} p={p} baseSize={15} maxLines={6} />
        </div>

        {/* 页脚 */}
        <HairRule p={p} style={{ marginTop: 26 }} />
        <div
          style={{
            marginTop: 14,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={microLabel(p, { fontSize: 9 })}>THE BOOK · COLLECTED EDITION</span>
          <span style={microLabel(p, { fontSize: 9 })}>{no}</span>
          <span style={{ fontFamily: CN_SANS, fontSize: 12, color: p.textSecondary, letterSpacing: "0.1em" }}>
            {meta.signature || "EDITED BY MYSELF"}
          </span>
        </div>
      </div>
    </SingleFrame>
  );
}

export default BookEditorial;
