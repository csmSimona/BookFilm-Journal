import type { JournalDesign, JournalDoc, Palette, PeriodInfo, Work } from "@/lib/types";
import {
  CN_SERIF,
  Cover,
  Frame,
  Rule,
  SANS,
  SERIF,
  fitCoverGrid,
  micro,
} from "../shared";

// 海报内部可用宽度：1242 总宽 - 左右 padding 各 70 - 少量安全冗余
const COVER_WALL_W = 1100;
// Layout A 海报墙可用高度（数量多，maxRows=14）
const AVAILABLE_H_A = 1260;
// Layout B 精选海报墙可用高度
const AVAILABLE_H_B = 700;

interface Props {
  doc: JournalDoc;
  design: JournalDesign;
  palette: Palette;
  period: PeriodInfo;
}

function avgRating(works: Work[]): number | null {
  const rated = works.filter((w) => typeof w.rating === "number");
  if (!rated.length) return null;
  return rated.reduce((s, w) => s + (w.rating ?? 0), 0) / rated.length;
}

export function WatchingYear({ doc, design, palette: p, period }: Props) {
  const films = doc.films;
  const count = films.length;
  const avg = avgRating(films);

  // Layout B — 精选海报墙
  if (design.layout === "b") {
    return (
      <Frame p={p}>
        <div
          style={{
            width: "100%",
            height: "100%",
            boxSizing: "border-box",
            padding: "60px 70px 44px",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div>
              <div
                style={{
                  fontFamily: SERIF,
                  fontSize: 220,
                  fontWeight: 700,
                  letterSpacing: "-0.05em",
                  lineHeight: 0.85,
                  color: p.ink,
                }}
              >
                {period.yearLabel}
              </div>
              <div
                style={{
                  fontFamily: SANS,
                  fontSize: 20,
                  letterSpacing: "0.26em",
                  color: p.accent,
                  marginTop: 10,
                }}
              >
                THE WATCHING YEAR
              </div>
              <div
                style={{
                  fontFamily: CN_SERIF,
                  fontSize: 20,
                  color: p.ink,
                  marginTop: 6,
                }}
              >
                我的观影报告
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={micro(p, { fontSize: 8, letterSpacing: "0.24em" })}>
                CINEMA ARCHIVE · VOL. {period.yearLabel}
              </div>
              <div
                style={{
                  fontFamily: SANS,
                  fontSize: 52,
                  fontWeight: 300,
                  lineHeight: 0.9,
                  color: p.ink,
                  marginTop: 8,
                }}
              >
                {String(count).padStart(2, "0")}
              </div>
            </div>
          </div>
          <Rule p={p} style={{ marginTop: 18 }} />

          {/* 精选海报墙（大尺寸） */}
          {count > 0 ? (() => {
            const grid = fitCoverGrid({
              count,
              width: COVER_WALL_W,
              height: AVAILABLE_H_B,
              gapX: 16,
              gapY: 18,
              captionH: 0,
              maxColumns: 6,
              maxRows: 4,
              maxRowHeight: 260,
              minRowHeight: 60,
            });
            const featured = films.slice(0, grid.fitCount);
            return (
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  marginTop: 18,
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 16,
                  justifyContent: "center",
                }}
              >
                {featured.map((f) => (
                  <Cover
                    key={f.id}
                    work={f}
                    p={p}
                    style={{
                      width: grid.cellWidth,
                      height: Math.round(grid.cellWidth / 0.72),
                      flex: "none",
                    }}
                    fit="cover"
                  />
                ))}
              </div>
            );
          })() : (
            <div
              style={{
                ...micro(p, { fontSize: 8, letterSpacing: "0.24em" }),
                padding: "40px 0",
                textAlign: "center",
              }}
            >
              NO FILMS RECORDED
            </div>
          )}

          {/* 统计条 */}
          <div
            style={{
              marginTop: 20,
              borderTop: `2px solid ${p.ink}`,
              paddingTop: 14,
              display: "flex",
            }}
          >
            {[
              { label: "FILMS", value: String(count).padStart(2, "0") },
              {
                label: "AVG.RATING",
                value: avg === null ? "—" : avg.toFixed(1),
              },
              {
                label: "TOTAL WORKS",
                value: String(count).padStart(2, "0"),
              },
            ].map((s, i) => (
              <div
                key={s.label}
                style={{
                  flex: 1,
                  textAlign: "center",
                  borderLeft: i === 0 ? "none" : `1px solid ${p.line}`,
                }}
              >
                <div
                  style={{
                    fontFamily: SANS,
                    fontSize: 52,
                    fontWeight: 300,
                    lineHeight: 0.9,
                    letterSpacing: "-0.04em",
                    color: p.ink,
                  }}
                >
                  {s.value}
                </div>
                <div style={{ ...micro(p, { fontSize: 8, letterSpacing: "0.22em" }), marginTop: 4 }}>
                  {s.label}
                </div>
              </div>
            ))}
          </div>

          {/* 关键词 + 总结 */}
          {doc.theme || doc.summary ? (
            <div style={{ marginTop: 18 }}>
              {doc.theme ? (
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <span
                    style={{
                      fontFamily: SANS,
                      fontSize: 7,
                      letterSpacing: "0.24em",
                      color: p.accent,
                    }}
                  >
                    THEME
                  </span>
                  <span
                    style={{
                      fontFamily: CN_SERIF,
                      fontSize: 14,
                      color: p.ink,
                      letterSpacing: "0.1em",
                    }}
                  >
                    「{doc.theme}」
                  </span>
                </div>
              ) : null}
              {doc.summary ? (
                <div
                  style={{
                    fontFamily: CN_SERIF,
                    fontSize: 13,
                    lineHeight: 1.7,
                    color: p.ink,
                    opacity: 0.88,
                  }}
                >
                  {doc.summary}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* footer */}
          <Rule p={p} style={{ marginTop: 14 }} />
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 6,
              gap: 16,
            }}
          >
            <span style={micro(p, { fontSize: 7, letterSpacing: "0.2em" })}>
              CINEMA ARCHIVE · {period.yearLabel}
            </span>
            <span style={micro(p, { fontSize: 7, letterSpacing: "0.2em" })}>
              A PERSONAL SCREEN DIARY
            </span>
          </div>
        </div>
      </Frame>
    );
  }

  // ---- Layout A (标准版) ----

  if (count === 0) {
    return (
      <Frame p={p}>
        <div
          style={{
            width: "100%",
            height: "100%",
            boxSizing: "border-box",
            padding: "60px 70px 44px",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              fontFamily: SERIF,
              fontSize: 220,
              fontWeight: 700,
              letterSpacing: "-0.05em",
              lineHeight: 0.85,
              color: p.ink,
            }}
          >
            {period.yearLabel}
          </div>
          <div
            style={{
              fontFamily: SANS,
              fontSize: 20,
              letterSpacing: "0.26em",
              color: p.accent,
              marginTop: 10,
            }}
          >
            THE WATCHING YEAR
          </div>
          <div
            style={{
              fontFamily: CN_SERIF,
              fontSize: 20,
              color: p.ink,
              marginTop: 6,
            }}
          >
            我的观影报告
          </div>
          <Rule p={p} style={{ marginTop: 18 }} />
          <div
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div style={micro(p, { fontSize: 8, letterSpacing: "0.24em" })}>
              NO FILMS RECORDED · 暂无记录
            </div>
          </div>
        </div>
      </Frame>
    );
  }

  const grid = fitCoverGrid({
    count,
    width: COVER_WALL_W,
    height: AVAILABLE_H_A,
    gapX: 16,
    gapY: 18,
    captionH: 12,
    maxColumns: 7,
    maxRows: 14,
    maxRowHeight: 240,
    minRowHeight: 60,
  });
  const posterH = Math.max(50, grid.rowHeight - 12);
  const posterW = Math.round(posterH * 0.72);

  return (
    <Frame p={p}>
      <div
        style={{
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          padding: "60px 70px 44px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <div
              style={{
                fontFamily: SERIF,
                fontSize: 220,
                fontWeight: 700,
                letterSpacing: "-0.05em",
                lineHeight: 0.85,
                color: p.ink,
              }}
            >
              {period.yearLabel}
            </div>
            <div
              style={{
                fontFamily: SANS,
                fontSize: 20,
                letterSpacing: "0.26em",
                color: p.accent,
                marginTop: 10,
              }}
            >
              THE WATCHING YEAR
            </div>
            <div
              style={{
                fontFamily: CN_SERIF,
                fontSize: 20,
                color: p.ink,
                marginTop: 6,
              }}
            >
              我的观影报告
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={micro(p, { fontSize: 8, letterSpacing: "0.24em" })}>
              CINEMA ARCHIVE · VOL. {period.yearLabel}
            </div>
          </div>
        </div>
        <Rule p={p} style={{ marginTop: 18 }} />

        {/* 海报墙 */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            marginTop: 18,
            display: "flex",
            flexWrap: "wrap",
            gap: 16,
            justifyContent: count <= 6 ? "center" : "flex-start",
          }}
        >
          {films.slice(0, grid.fitCount).map((f) => (
            <div key={f.id} style={{ width: posterW, flex: "none" }}>
              <Cover work={f} p={p} style={{ width: posterW, height: posterH }} fit="cover" />
              <div
                style={{
                  fontFamily: SANS,
                  fontSize: 7,
                  color: p.soft,
                  marginTop: 3,
                  letterSpacing: "0.08em",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  textAlign: "center",
                }}
              >
                {f.creator || f.year || "—"}
              </div>
            </div>
          ))}
        </div>

        {/* 大字数据区 */}
        <div
          style={{
            marginTop: 20,
            borderTop: `2px solid ${p.ink}`,
            paddingTop: 14,
            display: "flex",
          }}
        >
          {[
            { label: "FILMS", value: String(count).padStart(2, "0") },
            {
              label: "AVG.RATING",
              value: avg === null ? "—" : avg.toFixed(1),
            },
            {
              label: "TOTAL WORKS",
              value: String(count).padStart(2, "0"),
            },
          ].map((s, i) => (
            <div
              key={s.label}
              style={{
                flex: 1,
                textAlign: "center",
                borderLeft: i === 0 ? "none" : `1px solid ${p.line}`,
              }}
            >
              <div
                style={{
                  fontFamily: SANS,
                  fontSize: 52,
                  fontWeight: 300,
                  lineHeight: 0.9,
                  letterSpacing: "-0.04em",
                  color: p.ink,
                }}
              >
                {s.value}
              </div>
              <div style={{ ...micro(p, { fontSize: 8, letterSpacing: "0.22em" }), marginTop: 4 }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>

        {/* 关键词 + 总结 */}
        {doc.theme || doc.summary ? (
          <div style={{ marginTop: 22 }}>
            {doc.theme ? (
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <span
                  style={{
                    fontFamily: SANS,
                    fontSize: 7,
                    letterSpacing: "0.24em",
                    color: p.accent,
                  }}
                >
                  THEME
                </span>
                <span
                  style={{
                    fontFamily: CN_SERIF,
                    fontSize: 14,
                    color: p.ink,
                    letterSpacing: "0.1em",
                  }}
                >
                  「{doc.theme}」
                </span>
              </div>
            ) : null}
            {doc.summary ? (
              <div
                style={{
                  fontFamily: CN_SERIF,
                  fontSize: 14,
                  lineHeight: 1.7,
                  color: p.ink,
                  opacity: 0.88,
                }}
              >
                {doc.summary}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* footer */}
        <Rule p={p} style={{ marginTop: 12 }} />
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 6,
            gap: 16,
          }}
        >
          <span style={micro(p, { fontSize: 7, letterSpacing: "0.2em" })}>
            CINEMA ARCHIVE · {period.yearLabel}
          </span>
          <span style={micro(p, { fontSize: 7, letterSpacing: "0.2em" })}>
            A PERSONAL SCREEN DIARY
          </span>
        </div>
      </div>
    </Frame>
  );
}

export default WatchingYear;
