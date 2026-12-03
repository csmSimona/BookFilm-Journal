"use client";

import { collectionNoOf } from "@/store/useJournalStore";
import {
  CN_SANS,
  CN_SERIF,
  MetaChip,
  RatingBlock,
  ReviewText,
  SERIF,
  SingleFrame,
  SingleImage,
  SinglePosterProps,
  microLabel,
} from "./shared";

/**
 * 模板 03 · CINEMA ARCHIVE（电影档案版）
 * 电影资料馆藏品档案：居中海报 + 档案标签 + 展签影评。
 */
export function FilmArchive({ work, meta, palette: p }: SinglePosterProps) {
  const no = meta.collectionNo || collectionNoOf(work.id);
  const dateText = meta.watchDate || "";

  return (
    <SingleFrame p={p}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: "70px 110px 54px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          boxSizing: "border-box",
        }}
      >
        {/* 档案抬头 */}
        <div style={{ textAlign: "center" }}>
          <div style={microLabel(p, { fontSize: 11, letterSpacing: "0.34em", color: p.accent })}>
            FILM ARCHIVE · SCREEN COLLECTION
          </div>
          <div
            style={{
              width: 8,
              height: 8,
              background: p.accent,
              margin: "14px auto 0",
              transform: "rotate(45deg)",
            }}
          />
        </div>

        {/* 装裱海报 */}
        <div
          style={{
            marginTop: 32,
            background: p.surface,
            border: `1px solid ${p.divider}`,
            padding: 24,
          }}
        >
          <SingleImage
            work={work}
            p={p}
            ratio={0.68}
            fit="contain"
            label="MOVIE POSTER"
            style={{ width: 356 }}
          />
        </div>

        {/* 展签 */}
        <div style={{ marginTop: 28, width: "100%", textAlign: "center" }}>
          <div
            style={{
              fontFamily: CN_SERIF,
              fontSize: 34,
              fontWeight: 600,
              lineHeight: 1.25,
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
                fontSize: 14,
                fontStyle: "italic",
                color: p.textSecondary,
                marginTop: 6,
              }}
            >
              {meta.titleEn}
            </div>
          ) : null}
          <div
            style={{
              fontFamily: CN_SANS,
              fontSize: 13,
              color: p.textSecondary,
              marginTop: 8,
              letterSpacing: "0.1em",
            }}
          >
            {work.creator ? `导演 · ${work.creator}` : "—"}
          </div>
          <div style={{ marginTop: 14, display: "flex", justifyContent: "center" }}>
            <RatingBlock value={work.rating} p={p} starSize={16} numericSize={26} />
          </div>
        </div>

        {/* 档案信息 */}
        <div
          style={{
            marginTop: 18,
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <MetaChip label="CAST" value={meta.cast} p={p} />
          <MetaChip label="YEAR" value={work.year} p={p} />
          <MetaChip label="COUNTRY" value={meta.country} p={p} />
          <MetaChip label="GENRE" value={meta.genre} p={p} />
          <MetaChip label="RUNTIME" value={meta.runtime} p={p} />
          <MetaChip label="WATCHED" value={dateText} p={p} />
        </div>

        <div style={{ flex: 1 }} />

        {/* 展签影评 */}
        <div style={{ width: 780, maxWidth: "100%", textAlign: "center" }}>
          <div style={microLabel(p, { fontSize: 8.5, marginBottom: 12 })}>ARCHIVE NOTE · 观影札记</div>
          <ReviewText meta={meta} work={work} p={p} baseSize={14.5} maxLines={5} align="center" />
        </div>

        {/* 底部 */}
        <div
          style={{
            marginTop: 26,
            width: "100%",
            borderTop: `1px solid ${p.divider}`,
            paddingTop: 16,
            display: "flex",
            justifyContent: "center",
            gap: 14,
            alignItems: "center",
          }}
        >
          <span style={microLabel(p, { fontSize: 9 })}>{no}</span>
          <span style={{ color: p.decorative, fontSize: 8 }}>◆</span>
          <span style={microLabel(p, { fontSize: 9 })}>{dateText || "COLLECTED"}</span>
          {meta.signature ? (
            <>
              <span style={{ color: p.decorative, fontSize: 8 }}>◆</span>
              <span style={{ fontFamily: CN_SANS, fontSize: 11, color: p.textSecondary, letterSpacing: "0.12em" }}>
                {meta.signature}
              </span>
            </>
          ) : null}
        </div>
      </div>
    </SingleFrame>
  );
}

export default FilmArchive;
