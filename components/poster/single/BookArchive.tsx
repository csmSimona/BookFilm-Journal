"use client";

import { collectionNoOf } from "@/store/useJournalStore";
import {
  CN_SANS,
  MetaChip,
  RatingBlock,
  ReviewText,
  SingleFrame,
  SingleImage,
  SinglePosterProps,
  TitleBlock,
  microLabel,
} from "./shared";

/**
 * 模板 03 · ART ARCHIVE（美术馆档案版）
 * 美术馆藏品档案：居中封面 + 展签说明牌，克制精致。
 */
export function BookArchive({ work, meta, palette: p }: SinglePosterProps) {
  const no = meta.collectionNo || collectionNoOf(work.id);
  const dateText = meta.readEnd || meta.readStart || "";

  return (
    <SingleFrame p={p}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: "72px 110px 56px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          boxSizing: "border-box",
        }}
      >
        {/* 档案抬头 */}
        <div style={{ textAlign: "center" }}>
          <div style={microLabel(p, { fontSize: 11, letterSpacing: "0.34em", color: p.accent })}>
            THE COLLECTION · BOOK ARCHIVE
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

        {/* 装裱封面 */}
        <div
          style={{
            marginTop: 34,
            background: p.surface,
            border: `1px solid ${p.divider}`,
            padding: 26,
          }}
        >
          <SingleImage
            work={work}
            p={p}
            ratio={0.72}
            fit="contain"
            label="BOOK COVER"
            style={{ width: 352 }}
          />
        </div>

        {/* 展签 */}
        <div style={{ marginTop: 30, width: "100%", textAlign: "center" }}>
          <TitleBlock work={work} p={p} titleSize={36} subSize={13} align="center" />
          <div
            style={{
              marginTop: 10,
              display: "flex",
              justifyContent: "center",
              alignItems: "baseline",
              gap: 8,
            }}
          >
            <RatingBlock value={work.rating} p={p} starSize={16} numericSize={26} />
          </div>
        </div>

        {/* 档案信息 */}
        <div
          style={{
            marginTop: 20,
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <MetaChip label="PUBLISHER" value={meta.publisher} p={p} />
          <MetaChip label="YEAR" value={work.year} p={p} />
          <MetaChip label="TRANSLATOR" value={meta.translator} p={p} />
          <MetaChip label="ISBN" value={meta.isbn} p={p} />
          <MetaChip label="WORDS" value={meta.wordCount} p={p} />
          <MetaChip label="READ" value={[meta.readStart, meta.readEnd].filter(Boolean).join(" – ")} p={p} />
        </div>

        <div style={{ flex: 1 }} />

        {/* 展签式书评 */}
        <div style={{ width: 780, maxWidth: "100%", textAlign: "center" }}>
          <div style={microLabel(p, { fontSize: 8.5, marginBottom: 12 })}>EXHIBIT NOTE · 收藏札记</div>
          <ReviewText meta={meta} work={work} p={p} baseSize={14.5} maxLines={5} align="center" />
        </div>

        {/* 底部档案信息 */}
        <div
          style={{
            marginTop: 28,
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

export default BookArchive;
