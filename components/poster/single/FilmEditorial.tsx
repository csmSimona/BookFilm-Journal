"use client";

import { collectionNoOf } from "@/store/useJournalStore";
import {
  CN_SANS,
  CN_SERIF,
  HairRule,
  MetaRow,
  RatingBlock,
  ReviewText,
  SANS,
  SERIF,
  SingleFrame,
  SingleImage,
  SinglePosterProps,
  microLabel,
} from "./shared";

/**
 * 模板 02 · MOVIE EDITORIAL（电影杂志版）
 * 独立电影杂志 / 电影节画册：银幕条 + 大字片名 + 海报主体 + 杂志影评。
 */
export function FilmEditorial({ work, meta, palette: p }: SinglePosterProps) {
  const no = meta.collectionNo || collectionNoOf(work.id);
  const dateText = meta.watchDate || "";
  const rating = work.rating;

  return (
    <SingleFrame p={p}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: "0 0 48px",
          display: "flex",
          flexDirection: "column",
          boxSizing: "border-box",
        }}
      >
        {/* 银幕刊头条 */}
        <div
          style={{
            background: p.textPrimary,
            color: p.background,
            padding: "18px 70px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span
            style={{
              fontFamily: SANS,
              fontSize: 11,
              letterSpacing: "0.34em",
              textTransform: "uppercase",
            }}
          >
            FILM QUARTERLY · SCREENING
          </span>
          <span style={{ fontFamily: CN_SANS, fontSize: 11, letterSpacing: "0.2em" }}>
            {dateText || "个人观影特辑"}
          </span>
        </div>

        <div style={{ padding: "34px 70px 0", display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
          {/* 片名 */}
          <div
            style={{
              fontFamily: CN_SERIF,
              fontSize: 58,
              fontWeight: 600,
              lineHeight: 1.2,
              color: p.textPrimary,
              wordBreak: "break-all",
            }}
          >
            {work.title || "未命名"}
          </div>
          {meta.titleEn ? (
            <div
              style={{
                fontFamily: SERIF,
                fontSize: 17,
                fontStyle: "italic",
                color: p.textSecondary,
                marginTop: 10,
                letterSpacing: "0.04em",
              }}
            >
              {meta.titleEn}
            </div>
          ) : null}
          <div
            style={{
              fontFamily: CN_SANS,
              fontSize: 14,
              color: p.textSecondary,
              marginTop: 12,
              letterSpacing: "0.1em",
            }}
          >
            {[work.creator ? `导演 ${work.creator}` : "", work.year].filter(Boolean).join(" · ") || "—"}
          </div>

          {/* 海报 + 评分/信息 */}
          <div style={{ display: "flex", gap: 44, marginTop: 30 }}>
            <SingleImage
              work={work}
              p={p}
              ratio={0.68}
              fit="cover"
              label="MOVIE POSTER"
              style={{ width: 450, flex: "none" }}
            />
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
              <div style={microLabel(p, { fontSize: 9, color: p.accent })}>MY RATING · 个人评分</div>
              <div
                style={{
                  fontFamily: SERIF,
                  fontSize: 70,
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

              <HairRule p={p} style={{ marginTop: 22 }} />

              <div style={{ marginTop: 20, display: "grid", gap: 8 }}>
                <MetaRow label="主演" value={meta.cast} p={p} />
                <MetaRow label="制片国家/地区" value={meta.country} p={p} />
                <MetaRow label="类型" value={meta.genre} p={p} />
                <MetaRow label="片长" value={meta.runtime} p={p} />
                <MetaRow label="观影日期" value={dateText} p={p} />
              </div>
            </div>
          </div>

          <div style={{ flex: 1 }} />

          {/* 杂志影评 */}
          <div style={{ borderTop: `2px solid ${p.textPrimary}`, paddingTop: 18 }}>
            <div style={microLabel(p, { fontSize: 9, color: p.accent, marginBottom: 12 })}>
              CRITIQUE · 影评
            </div>
            <ReviewText meta={meta} work={work} p={p} baseSize={15} maxLines={6} />
          </div>

          <HairRule p={p} style={{ marginTop: 24 }} />
          <div
            style={{
              marginTop: 14,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span style={microLabel(p, { fontSize: 9 })}>COLLECTED · {no}</span>
            <span style={{ fontFamily: CN_SANS, fontSize: 12, color: p.textSecondary, letterSpacing: "0.1em" }}>
              {meta.signature || "BY A CINEPHILE"}
            </span>
          </div>
        </div>
      </div>
    </SingleFrame>
  );
}

export default FilmEditorial;
