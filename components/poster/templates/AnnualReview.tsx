import { CATEGORY_META } from "@/lib/types";
import type { JournalDesign, JournalDoc, Palette, PeriodInfo, Work } from "@/lib/types";
import {
  CN_SERIF,
  Cover,
  Frame,
  Rule,
  SANS,
  SERIF,
  fitCoverGrid,
  formatRating,
  micro,
} from "../shared";

// 海报内部可用宽度：1242 总宽 - 左右 padding 各 70 - 少量安全冗余
const COVER_WALL_W = 1100;
// Layout A 封面墙可用高度（海报总高 1660 - header≈260 - 大字数据区≈120 - footer≈40 - 类别标题/间隔≈100 - 安全冗余）
const AVAILABLE_H_A = 1260;
// Layout B 精选封面墙可用高度（下面还有 statBar + theme + footer）
const AVAILABLE_H_B = 680;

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

function pickFavorite(works: Work[], favorite?: string): Work | undefined {
  if (favorite) {
    const hit = works.find((w) => w.title === favorite);
    if (hit) return hit;
  }
  const rated = works.filter((w) => typeof w.rating === "number");
  if (rated.length) {
    return rated.reduce((a, b) => ((b.rating ?? 0) > (a.rating ?? 0) ? b : a), rated[0]);
  }
  return works.find((w) => w.title);
}

const CATEGORY_ORDER: ("books" | "films" | "music")[] = ["books", "films", "music"];

export function AnnualReview({ doc, design, palette: p, period }: Props) {
  const categories = CATEGORY_ORDER.map((cat) => ({
    key: cat,
    works:
      cat === "books" ? doc.books : cat === "films" ? doc.films : doc.music,
    meta: CATEGORY_META[cat],
  }));

  const total = doc.books.length + doc.films.length + doc.music.length;
  const allWorks: Work[] = [...doc.books, ...doc.films, ...doc.music];
  const overallAvg = avgRating(allWorks);

  // ---- Layout B (头条版) ----
  if (design.layout === "b") {
    const featured = pickFavorite(allWorks, doc.favorite) || allWorks.find((w) => w.title);

    const statBar = (
      <div
        style={{
          display: "flex",
          gap: 0,
          borderTop: `2px solid ${p.ink}`,
          marginTop: 18,
        }}
      >
        {[
          { label: "BOOKS", value: doc.books.length },
          { label: "FILMS", value: doc.films.length },
          { label: "MUSIC", value: doc.music.length },
          { label: "TOTAL", value: total },
          { label: "AVG.RATING", value: overallAvg === null ? "—" : overallAvg.toFixed(1) },
        ].map((s, i) => (
          <div
            key={s.label}
            style={{
              flex: 1,
              padding: "14px 0",
              borderLeft: i === 0 ? "none" : `1px solid ${p.line}`,
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontFamily: SANS,
                fontSize: 32,
                fontWeight: 300,
                lineHeight: 0.95,
                letterSpacing: "-0.03em",
                color: p.ink,
              }}
            >
              {s.value}
            </div>
            <div style={{ ...micro(p, { fontSize: 6.5, letterSpacing: "0.2em" }), marginTop: 4 }}>
              {s.label}
            </div>
          </div>
        ))}
      </div>
    );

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
          <div style={{ display: "flex", gap: 40, alignItems: "flex-start" }}>
            {featured ? (
              <Cover
                work={featured}
                p={p}
                style={{ width: 240, height: 336, flex: "none" }}
                fit="cover"
              />
            ) : null}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontFamily: SERIF,
                  fontSize: 180,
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
                  fontSize: 22,
                  letterSpacing: "0.28em",
                  color: p.accent,
                  marginTop: 14,
                }}
              >
                ANNUAL CULTURE REVIEW
              </div>
              <div
                style={{
                  fontFamily: CN_SERIF,
                  fontSize: 20,
                  letterSpacing: "0.14em",
                  color: p.ink,
                  marginTop: 8,
                }}
              >
                {doc.theme || period.cn}
              </div>
              <div
                style={{
                  fontFamily: SANS,
                  fontSize: 10,
                  letterSpacing: "0.22em",
                  color: p.soft,
                  marginTop: 10,
                  textTransform: "uppercase",
                }}
              >
                {period.en}
              </div>
              {doc.summary ? (
                <div
                  style={{
                    fontFamily: CN_SERIF,
                    fontSize: 13,
                    lineHeight: 1.7,
                    color: p.ink,
                    marginTop: 14,
                    opacity: 0.85,
                  }}
                >
                  {doc.summary}
                </div>
              ) : null}
            </div>
          </div>

          <Rule p={p} style={{ marginTop: 22 }} />

          {statBar}

          {/* 精选封面墙 */}
          {allWorks.length > 0 ? (() => {
            const grid = fitCoverGrid({
              count: allWorks.length,
              width: COVER_WALL_W,
              height: AVAILABLE_H_B,
              gapX: 14,
              gapY: 16,
              captionH: 0,
              maxColumns: 8,
              maxRows: 8,
              maxRowHeight: 180,
              minRowHeight: 60,
            });
            const featuredMixed = allWorks.slice(0, grid.fitCount);
            return (
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  marginTop: 20,
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 14,
                  justifyContent: "center",
                  alignItems: "flex-start",
                }}
              >
                {featuredMixed.map((w) => (
                  <Cover
                    key={w.id}
                    work={w}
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
          })() : null}

          {/* footer */}
          <Rule p={p} style={{ marginTop: 16 }} />
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 8,
              gap: 16,
            }}
          >
            <span style={micro(p, { fontSize: 7, letterSpacing: "0.2em" })}>
              CULTURE REVIEW · {period.cn}
            </span>
            <span style={micro(p, { fontSize: 7, letterSpacing: "0.2em" })}>
              A PERSONAL ARCHIVE
            </span>
            <span style={micro(p, { fontSize: 7, letterSpacing: "0.2em" })}>
              ANNUAL · {period.yearLabel}
            </span>
          </div>
        </div>
      </Frame>
    );
  }

  // ---- Layout A (标准版) ----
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
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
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
          <div style={{ textAlign: "right", maxWidth: 640 }}>
            <div
              style={{
                fontFamily: SANS,
                fontSize: 22,
                letterSpacing: "0.28em",
                color: p.accent,
              }}
            >
              ANNUAL CULTURE REVIEW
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
              {doc.theme || period.cn}
            </div>
            <div
              style={{
                fontFamily: SANS,
                fontSize: 10,
                letterSpacing: "0.22em",
                color: p.soft,
                textTransform: "uppercase",
                marginTop: 8,
              }}
            >
              {period.en}
            </div>
          </div>
        </div>

        <Rule p={p} style={{ marginTop: 20 }} />

        {/* 封面墙 — 三类共享一个网格，尺寸由总数量决定 */}
        {(() => {
          const allMixed = categories.flatMap(({ key, works }) =>
            works.map((w) => ({ key, w })),
          );
          const mixedGrid = fitCoverGrid({
            count: allMixed.length,
            width: COVER_WALL_W,
            height: AVAILABLE_H_A,
            gapX: 16,
            gapY: 18,
            captionH: 0,
            maxColumns: 8,
            maxRows: 12,
            maxRowHeight: 180,
            minRowHeight: 60,
          });

          // 每类封面数量按比例从 fitCount 里分
          const fitTotal = mixedGrid.fitCount;
          const origCount = allMixed.length || 1;
          let remaining = fitTotal;
          const perCatFit = categories.map((c, i) => {
            if (c.works.length === 0) return 0;
            const isLast = i === categories.length - 1 || categories.slice(i + 1).every((x) => x.works.length === 0);
            const share = isLast ? remaining : Math.max(1, Math.round((c.works.length / origCount) * fitTotal));
            remaining -= share;
            return share;
          });

          let consumed = 0;
          const cellW = mixedGrid.cellWidth;
          return (
            <div style={{ marginTop: 18, flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 14 }}>
              {categories.map(({ key, works, meta }, i) => {
                if (!works.length) return null;
                const catFit = Math.min(perCatFit[i], works.length);
                const catWorks = works.slice(0, catFit);
                consumed += catFit;
                const isMusic = key === "music";
                const coverH = isMusic ? cellW : Math.round(cellW * 1.4);
                return (
                  <div key={key}>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                      <span style={{ fontFamily: SANS, fontSize: 8, letterSpacing: "0.2em", color: p.accent }}>
                        {meta.index}
                      </span>
                      <span style={{ fontFamily: SANS, fontSize: 10, letterSpacing: "0.22em", color: p.soft }}>
                        {meta.en}
                      </span>
                      <span style={{ fontFamily: CN_SERIF, fontSize: 11, letterSpacing: "0.14em", color: p.ink }}>
                        {meta.cn}
                      </span>
                      <span style={{ fontFamily: SANS, fontSize: 18, fontWeight: 700, color: p.ink, marginLeft: "auto" }}>
                        {String(works.length).padStart(2, "0")}
                      </span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 16,
                        marginTop: 10,
                        justifyContent: works.length <= 6 ? "center" : "flex-start",
                      }}
                    >
                      {catWorks.map((w) => (
                        <Cover
                          key={w.id}
                          work={w}
                          p={p}
                          style={{ width: cellW, height: coverH, flex: "none" }}
                          fit={isMusic ? "contain" : "cover"}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* 大字数据区 */}
        <div
          style={{
            marginTop: 20,
            borderTop: `2px solid ${p.ink}`,
            paddingTop: 16,
            display: "flex",
          }}
        >
          {[
            { label: "BOOKS", value: String(doc.books.length).padStart(2, "0") },
            { label: "FILMS", value: String(doc.films.length).padStart(2, "0") },
            { label: "MUSIC", value: String(doc.music.length).padStart(2, "0") },
            { label: "TOTAL", value: String(total).padStart(2, "0") },
            {
              label: "AVG.RATING",
              value: overallAvg === null ? "—" : overallAvg.toFixed(1),
            },
          ].map((s, i) => (
            <div
              key={s.label}
              style={{
                flex: 1,
                borderLeft: i === 0 ? "none" : `1px solid ${p.line}`,
                textAlign: "center",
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
            CULTURE REVIEW · {period.cn}
          </span>
          <span style={micro(p, { fontSize: 7, letterSpacing: "0.2em" })}>
            A PERSONAL ARCHIVE
          </span>
          <span style={micro(p, { fontSize: 7, letterSpacing: "0.2em" })}>
            ANNUAL · {period.yearLabel}
          </span>
        </div>
      </div>
    </Frame>
  );
}

export default AnnualReview;
