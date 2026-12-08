import { CATEGORY_META, flattenWorks } from "@/lib/types";
import type { JournalDesign, JournalDoc, Palette, PeriodInfo } from "@/lib/types";
import { periodLabelCn, periodTitleCn, periodTitleEn } from "@/lib/period";
import {
  CN_SANS,
  CN_SERIF,
  Cover,
  Frame,
  POSTER_W,
  Rule,
  SANS,
  SERIF,
  SegmentedText,
  formatRating,
  micro,
} from "../shared";

interface Props {
  doc: JournalDoc;
  design: JournalDesign;
  palette: Palette;
  period: PeriodInfo;
}

function accession(period: PeriodInfo, index: number) {
  return `NO. ${period.yearLabel}.${period.big}.${String(index).padStart(2, "0")}`;
}

function CatalogueLabel({
  entry,
  index,
  p,
  period,
  compact,
}: {
  entry: ReturnType<typeof flattenWorks>[number];
  index: number;
  p: Palette;
  period: PeriodInfo;
  compact: boolean;
}) {
  const meta = CATEGORY_META[entry.category];
  return (
    <div
      style={{
        marginTop: 8,
        paddingTop: 7,
        borderTop: `1px solid ${p.ink}`,
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 10,
        flex: "none",
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            fontFamily: CN_SERIF,
            fontSize: compact ? 12.5 : 15,
            letterSpacing: "0.04em",
            color: p.ink,
            lineHeight: 1.4,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {entry.work.title || "未命名作品"}
        </div>
        <div
          style={{
            ...micro(p, { fontSize: compact ? 6.5 : 7.5, letterSpacing: "0.14em" }),
            marginTop: 4,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {entry.work.creator || "佚名"}
          {entry.work.year ? ` · ${entry.work.year}` : ""} · {meta.en}
        </div>
      </div>
      <div style={{ textAlign: "right", flex: "none" }}>
        <div style={{ ...micro(p, { fontSize: 6, letterSpacing: "0.16em" }), color: p.accent }}>
          {meta.cn} · {String(index).padStart(2, "0")}
        </div>
        <div
          style={{
            fontFamily: SANS,
            fontSize: compact ? 6 : 6.5,
            letterSpacing: "0.08em",
            color: p.soft,
            marginTop: 4,
          }}
        >
          {accession(period, index)}
        </div>
      </div>
    </div>
  );
}

export function MuseumArchive({ doc, design, palette: p, period }: Props) {
  const all = flattenWorks(doc);
  const titleCn = periodTitleCn(period);
  const titleEn = periodTitleEn(period);
  const titleSize = Math.max(26, Math.min(56, Math.floor(700 / Math.max(3, titleCn.length))));

  const counts = {
    books: doc.books.length,
    films: doc.films.length,
    music: doc.music.length,
  };

  const columns = all.length <= 6 ? 3 : all.length <= 12 ? 3 : all.length <= 20 ? 4 : 5;
  const rows = Math.max(1, Math.ceil(all.length / columns));
  const gap = all.length > 16 ? 16 : 22;
  const compact = rows >= 4 || all.length > 12;
  const labelH = compact ? 48 : 62;
  const gridHeight = 1150;
  const rowHeight = (gridHeight - (rows - 1) * gap) / rows;
  const cellHeight = rows <= 2 ? Math.min(520, rowHeight) : rowHeight;

  // 封面固定书籍比例（宽/高 = 0.72），在装裱框内居中，不随格子宽高形状变化
  const CONTENT_W = POSTER_W - 160; // Frame 左右 padding 各 80
  const rowH = Math.max(120, Math.round(cellHeight));
  const cellW = (CONTENT_W - (columns - 1) * gap) / columns;
  const cellPad = compact ? 7 : 10;
  const boxH = rowH - labelH - cellPad * 2 - 2;
  const boxW = cellW - cellPad * 2 - 2;
  const COVER_RATIO = 0.72;
  let coverH = boxH;
  let coverW = coverH * COVER_RATIO;
  if (coverW > boxW) {
    coverW = boxW;
    coverH = coverW / COVER_RATIO;
  }

  return (
    <Frame p={p}>
      {/* Double catalogue frame */}
      <div
        style={{
          position: "absolute",
          inset: 20,
          border: `1px solid ${p.line}`,
          pointerEvents: "none",
          zIndex: 2,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 26,
          border: `1px solid ${p.ink}`,
          opacity: 0.28,
          pointerEvents: "none",
          zIndex: 2,
        }}
      />

      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          padding: "64px 80px 48px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Masthead */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 7, height: 7, background: p.accent, display: "inline-block" }} />
            <span style={micro(p, { color: p.ink, fontSize: 9, letterSpacing: "0.34em" })}>
              THE MONTHLY RECORD
            </span>
          </div>
          <span style={micro(p, { fontSize: 7.5, letterSpacing: "0.24em" })}>
            BOOKS · FILMS · MUSIC
          </span>
          <span style={micro(p, { color: p.ink, fontSize: 7.5, letterSpacing: "0.22em" })}>
            No. {period.volLabel} / {period.yearLabel}
          </span>
        </div>
        <Rule p={p} style={{ marginTop: 14 }} />

        {/* Title */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 28,
            marginTop: 22,
            flex: "none",
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={micro(p, { fontSize: 7, letterSpacing: "0.3em" })}>
              本月记录 · MONTHLY REVIEW
            </div>
            <div
              style={{
                fontFamily: CN_SERIF,
                fontSize: titleSize,
                letterSpacing: "0.12em",
                lineHeight: 1.25,
                color: p.ink,
                marginTop: 10,
                whiteSpace: "nowrap",
              }}
            >
              <SegmentedText text={titleCn} suffix="记录" />
            </div>
            <div
              style={{
                fontFamily: SERIF,
                fontSize: 20,
                letterSpacing: "0.24em",
                color: p.accent,
                marginTop: 8,
              }}
            >
              {titleEn}
            </div>
          </div>
          <div style={{ textAlign: "right", flex: "none", paddingBottom: 4 }}>
            <div style={micro(p, { fontSize: 7, letterSpacing: "0.22em" })}>THIS ISSUE</div>
            <div
              style={{
                fontFamily: SERIF,
                fontSize: 46,
                lineHeight: 1,
                color: p.ink,
                marginTop: 6,
              }}
            >
              {String(all.length).padStart(2, "0")}
            </div>
            <div style={micro(p, { fontSize: 7, letterSpacing: "0.18em" })}>件作品</div>
            {doc.theme ? (
              <div
                style={{
                  fontFamily: CN_SERIF,
                  fontSize: 12.5,
                  letterSpacing: "0.1em",
                  color: p.soft,
                  marginTop: 12,
                  maxWidth: 300,
                  lineHeight: 1.6,
                }}
              >
                「{doc.theme}」
              </div>
            ) : null}
          </div>
        </div>

        <Rule p={p} style={{ marginTop: 20, height: 1 }} />

        {/* Collection */}
        <div style={{ flex: 1, minHeight: 0, marginTop: 20, display: "flex", flexDirection: "column" }}>
          {all.length === 0 ? (
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 20,
                border: `1px solid ${p.line}`,
              }}
            >
              <div style={{ fontFamily: SERIF, fontSize: 66, lineHeight: 1, color: p.line }}>
                00
              </div>
              <div
                style={{
                  fontFamily: CN_SERIF,
                  fontSize: 17,
                  letterSpacing: "0.28em",
                  color: p.ink,
                }}
              >
                本期暂无记录
              </div>
              <div style={micro(p, { fontSize: 7, letterSpacing: "0.26em" })}>
                NOTHING HERE YET — ADD YOUR FIRST WORK
              </div>
            </div>
          ) : design.layout === "b" ? (
            /* Catalogue index */
            <div style={{ flex: 1, minHeight: 0, display: "flex", gap: 44 }}>
              {(() => {
                const catalogueColumns = all.length > 7 ? 2 : 1;
                const perColumn = Math.ceil(all.length / catalogueColumns);
                const columnsData = Array.from({ length: catalogueColumns }, (_, ci) =>
                  all.slice(ci * perColumn, (ci + 1) * perColumn),
                );
                const tight = all.length > 12;
                return columnsData.map((items, ci) => (
                  <div
                    key={ci}
                    style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}
                  >
                    {items.map((entry, i) => {
                      const meta = CATEGORY_META[entry.category];
                      const index = ci * perColumn + i + 1;
                      return (
                        <div
                          key={entry.work.id}
                          style={{
                            flex: "1 1 0",
                            minHeight: 0,
                            display: "flex",
                            alignItems: "center",
                            gap: 14,
                            borderBottom: `1px solid ${p.line}`,
                            overflow: "hidden",
                          }}
                        >
                          <span
                            style={{
                              fontFamily: SERIF,
                              fontSize: tight ? 20 : 30,
                              lineHeight: 1,
                              color: p.accent,
                              width: 36,
                              flex: "none",
                            }}
                          >
                            {String(index).padStart(2, "0")}
                          </span>
                          <Cover
                            work={entry.work}
                            p={p}
                            fit={entry.category === "music" ? "contain" : "cover"}
                            style={{
                              width: tight ? 50 : 84,
                              height: tight ? 68 : 116,
                              flex: "none",
                            }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div
                              style={{
                                fontFamily: CN_SERIF,
                                fontSize: tight ? 13 : 18,
                                letterSpacing: "0.04em",
                                color: p.ink,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {entry.work.title || "未命名作品"}
                            </div>
                            <div
                              style={{
                                ...micro(p, { fontSize: 7, letterSpacing: "0.12em" }),
                                marginTop: 5,
                              }}
                            >
                              {entry.work.creator || "佚名"}
                              {entry.work.year ? ` · ${entry.work.year}` : ""} · {meta.cn}
                            </div>
                            {entry.work.note && !tight ? (
                              <div
                                style={{
                                  fontFamily: SANS,
                                  fontSize: 9,
                                  lineHeight: 1.6,
                                  color: p.soft,
                                  marginTop: 5,
                                  display: "-webkit-box",
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: "vertical",
                                  overflow: "hidden",
                                }}
                              >
                                {entry.work.note}
                              </div>
                            ) : null}
                            <div
                              style={{
                                fontFamily: SANS,
                                fontSize: 6.5,
                                letterSpacing: "0.1em",
                                color: p.soft,
                                marginTop: 5,
                              }}
                            >
                              {accession(period, index)}
                            </div>
                          </div>
                          <div style={{ textAlign: "right", flex: "none" }}>
                            <div style={{ fontFamily: SERIF, fontSize: 15, color: p.ink }}>
                              {formatRating(entry.work.rating)}
                            </div>
                            <div style={micro(p, { fontSize: 6, letterSpacing: "0.14em" })}>
                              / 10
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ));
              })()}
            </div>
          ) : (
            /* Exhibition wall */
            <div
              style={{
                flex: 1,
                minHeight: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  width: "100%",
                  display: "grid",
                  gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${rows}, ${Math.max(120, Math.round(cellHeight))}px)`,
                  columnGap: gap,
                  rowGap: gap,
                }}
              >
                {all.map((entry, i) => (
                  <div
                    key={entry.work.id}
                    style={{
                      minWidth: 0,
                      minHeight: 0,
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <div
                      style={{
                        position: "relative",
                        flex: 1,
                        minHeight: 0,
                        background: p.surface,
                        border: `1px solid ${p.line}`,
                        overflow: "hidden",
                      }}
                    >
                      {/* 封面本身的放大模糊背景，填充竖版封面两侧的留白 */}
                      {entry.work.cover ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={entry.work.cover}
                            alt=""
                            aria-hidden
                            draggable={false}
                            referrerPolicy="no-referrer"
                            style={{
                              position: "absolute",
                              inset: 0,
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                              filter: "blur(18px)",
                              transform: "scale(1.25)",
                              opacity: 0.9,
                            }}
                          />
                          {/* 薄纱让背景柔和、清晰封面更突出，不改变封面本身颜色 */}
                          <div style={{ position: "absolute", inset: 0, background: p.surface, opacity: 0.3 }} />
                        </>
                      ) : null}
                      <div
                        style={{
                          position: "relative",
                          width: "100%",
                          height: "100%",
                          boxSizing: "border-box",
                          padding: cellPad,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Cover
                          work={entry.work}
                          p={p}
                          fit={entry.category === "music" ? "contain" : "cover"}
                          style={{ width: Math.round(coverW), height: Math.round(coverH), border: "none" }}
                        />
                      </div>
                    </div>
                    <CatalogueLabel
                      entry={entry}
                      index={i + 1}
                      p={p}
                      period={period}
                      compact={compact}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ flex: "none", marginTop: 18 }}>
          <Rule p={p} />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 20,
              paddingTop: 12,
            }}
          >
            <span style={micro(p, { fontSize: 7, letterSpacing: "0.24em" })}>
              {periodLabelCn(period)} · 书 {String(counts.books).padStart(2, "0")} / 影{" "}
              {String(counts.films).padStart(2, "0")} / 音 {String(counts.music).padStart(2, "0")}
            </span>
            <span
              style={{
                fontFamily: CN_SANS,
                fontSize: 11,
                letterSpacing: "0.14em",
                color: p.accent,
              }}
            >
              {doc.favorite ? `本期最爱 · ${doc.favorite}` : "A MONTHLY RECORD OF BOOKS, FILMS & MUSIC"}
            </span>
            <span style={micro(p, { fontSize: 7, letterSpacing: "0.2em" })}>
              RECORDED IN {period.yearLabel}
            </span>
          </div>
        </div>
      </div>
    </Frame>
  );
}
