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
// Layout A 封面网格可用高度（带 caption）
const AVAILABLE_H_A = 1200;
// Layout B 精选封面墙可用高度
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

function uniqueCreators(works: Work[]): number {
  const set = new Set<string>();
  works.forEach((w) => {
    if (w.creator) set.add(w.creator);
  });
  return set.size;
}

export function ReadingYear({ doc, design, palette: p, period }: Props) {
  const books = doc.books;
  const count = books.length;
  const avg = avgRating(books);
  const authors = uniqueCreators(books);
  // Layout B — 精选封面墙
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
                  fontSize: 210,
                  fontWeight: 700,
                  letterSpacing: "-0.04em",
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
                THE READING YEAR
              </div>
              <div
                style={{
                  fontFamily: CN_SERIF,
                  fontSize: 20,
                  letterSpacing: "0.14em",
                  color: p.ink,
                  marginTop: 6,
                }}
              >
                我的阅读报告
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={micro(p, { fontSize: 8, letterSpacing: "0.24em" })}>
                BOOK ARCHIVE · VOL. {period.yearLabel}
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

          {/* 精选封面墙（大尺寸） */}
          {count > 0 ? (() => {
            const grid = fitCoverGrid({
              count,
              width: COVER_WALL_W,
              height: AVAILABLE_H_B,
              gapX: 22,
              gapY: 26,
              captionH: 0,
              maxColumns: 6,
              maxRows: 4,
              maxRowHeight: 260,
              minRowHeight: 60,
            });
            const featured = books.slice(0, grid.fitCount);
            return (
              <div
                style={{
                  marginTop: 18,
                  flex: 1,
                  minHeight: 0,
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 22,
                  justifyContent: "center",
                }}
              >
                {featured.map((b) => (
                  <Cover
                    key={b.id}
                    work={b}
                    p={p}
                    style={{
                      width: grid.cellWidth,
                      height: Math.round(grid.cellWidth / 0.71),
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
              NO BOOKS RECORDED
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
              { label: "BOOKS", value: String(count).padStart(2, "0") },
              {
                label: "AVG",
                value: avg === null ? "—" : avg.toFixed(1),
              },
              {
                label: "AUTHORS",
                value: String(authors).padStart(2, "0"),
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
                    fontSize: 36,
                    fontWeight: 300,
                    color: p.ink,
                    lineHeight: 1,
                  }}
                >
                  {s.value}
                </div>
                <div style={{ ...micro(p, { fontSize: 7, letterSpacing: "0.2em" }), marginTop: 4 }}>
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
              BOOKS READ / NOTES KEPT
            </span>
            <span style={micro(p, { fontSize: 7, letterSpacing: "0.2em" })}>
              THE READING YEAR · {period.yearLabel}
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
              fontSize: 210,
              fontWeight: 700,
              letterSpacing: "-0.04em",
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
            THE READING YEAR
          </div>
          <div
            style={{
              fontFamily: CN_SERIF,
              fontSize: 20,
              letterSpacing: "0.14em",
              color: p.ink,
              marginTop: 6,
            }}
          >
            我的阅读报告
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
            <div
              style={{
                ...micro(p, { fontSize: 8, letterSpacing: "0.24em" }),
              }}
            >
              NO BOOKS RECORDED · 暂无记录
            </div>
          </div>
        </div>
      </Frame>
    );
  }

  // 根据数量动态算封面网格
  const grid = fitCoverGrid({
    count,
    width: COVER_WALL_W,
    height: AVAILABLE_H_A,
    gapX: 22,
    gapY: 22,
    captionH: 32,
    maxColumns: 6,
    maxRows: 12,
    maxRowHeight: 260,
    minRowHeight: 60,
  });
  const coverH = Math.max(50, grid.rowHeight - 32);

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
                fontSize: 210,
                fontWeight: 700,
                letterSpacing: "-0.04em",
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
              THE READING YEAR
            </div>
            <div
              style={{
                fontFamily: CN_SERIF,
                fontSize: 20,
                letterSpacing: "0.14em",
                color: p.ink,
                marginTop: 6,
              }}
            >
              我的阅读报告
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={micro(p, { fontSize: 8, letterSpacing: "0.24em" })}>
              BOOK ARCHIVE · VOL. {period.yearLabel}
            </div>
          </div>
        </div>
        <Rule p={p} style={{ marginTop: 18 }} />

        {/* 封面网格 */}
        <div
          style={{
            marginTop: 18,
            flex: 1,
            minHeight: 0,
            padding: "24px 30px",
            display: "flex",
            flexWrap: "wrap",
            gap: 22,
            justifyContent: count <= 6 ? "center" : "flex-start",
          }}
        >
          {books.map((b) => (
            <div key={b.id} style={{ width: grid.cellWidth, flex: "none" }}>
              <Cover
                work={b}
                p={p}
                style={{ width: grid.cellWidth, height: coverH }}
                fit="cover"
              />
              <div
                style={{
                  fontFamily: CN_SERIF,
                  fontSize: 11,
                  color: p.ink,
                  marginTop: 6,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {b.title}
              </div>
              <div
                style={{
                  fontFamily: SANS,
                  fontSize: 8,
                  color: p.soft,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {b.creator || "—"}
              </div>
            </div>
          ))}
        </div>

        {/* 统计条 */}
        <div
          style={{
            marginTop: 18,
            borderTop: `1px solid ${p.line}`,
            paddingTop: 14,
            display: "flex",
          }}
        >
          {[
            { label: "BOOKS", value: String(count).padStart(2, "0") },
            {
              label: "AVG",
              value: avg === null ? "—" : avg.toFixed(1),
            },
            {
              label: "AUTHORS",
              value: String(authors).padStart(2, "0"),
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
                  fontSize: 36,
                  fontWeight: 300,
                  color: p.ink,
                  lineHeight: 1,
                }}
              >
                {s.value}
              </div>
              <div style={{ ...micro(p, { fontSize: 7, letterSpacing: "0.2em" }), marginTop: 4 }}>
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
            BOOKS READ / NOTES KEPT
          </span>
          <span style={micro(p, { fontSize: 7, letterSpacing: "0.2em" })}>
            THE READING YEAR · {period.yearLabel}
          </span>
        </div>
      </div>
    </Frame>
  );
}

export default ReadingYear;
