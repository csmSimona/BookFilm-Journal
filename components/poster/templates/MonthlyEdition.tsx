import { CATEGORY_META, flattenWorks } from "@/lib/types";
import type { JournalDesign, JournalDoc, Palette, PeriodInfo } from "@/lib/types";
import { periodLabelCn, periodTitleEn } from "@/lib/period";
import {
  CN_SANS,
  CN_SERIF,
  Cover,
  Frame,
  Rule,
  SANS,
  SERIF,
  fitCoverGrid,
  formatRating,
  micro,
  RatingMarks,
  SegmentedText,
} from "../shared";

interface Props {
  doc: JournalDoc;
  design: JournalDesign;
  palette: Palette;
  period: PeriodInfo;
}

function Caption({
  index,
  title,
  meta,
  p,
  featured = false,
  compact = false,
}: {
  index: string;
  title: string;
  meta: string;
  p: Palette;
  featured?: boolean;
  compact?: boolean;
}) {
  return (
    <div style={{ paddingTop: featured ? 11 : compact ? 5 : 8, flex: "none" }}>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 6,
          fontFamily: CN_SERIF,
          fontSize: featured ? 19 : compact ? 14 : 16,
          lineHeight: 1.35,
          color: p.ink,
          letterSpacing: "0.01em",
        }}
      >
        <span
          style={{
            fontFamily: SANS,
            fontSize: 12,
            letterSpacing: "0.14em",
            color: p.accent,
            flex: "none",
          }}
        >
          {index}
        </span>
        <span
          style={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            minWidth: 0,
          }}
        >
          {title || "未命名"}
        </span>
      </div>
      <div
        style={{
          ...micro(p, { fontSize: featured ? 9.5 : 8.5, letterSpacing: "0.14em" }),
          marginTop: 4,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          display: compact ? "none" : "block",
        }}
      >
        {meta}
      </div>
    </div>
  );
}

const COLLAGE_GAP = 18;
const COLLAGE_CAPTION_H = 44;

type Entry = ReturnType<typeof flattenWorks>[number];

/** 音乐专辑多为方图，在竖版格子里按 1:1 居中完整显示，不裁切。 */
function TileCover({ entry, p }: { entry: Entry; p: Palette }) {
  if (entry.category !== "music") {
    return <Cover work={entry.work} p={p} style={{ flex: 1, minHeight: 0 }} />;
  }
  return (
    <div
      style={{
        width: "100%",
        aspectRatio: "1 / 1",
        maxHeight: "calc(100% - 52px)",
        flex: "0 1 auto",
        minHeight: 0,
      }}
    >
      <Cover work={entry.work} p={p} fit="contain" style={{ width: "100%", height: "100%" }} />
    </div>
  );
}

/** 方图作品与说明文字作为一组垂直居中，避免说明离封面过远。 */
function tileJustify(category: Entry["category"]) {
  return category === "music" ? "center" : "flex-start";
}

/** Pick columns for a collage grid where the first N tiles span 2×2. */
function fitCollageGrid(count: number, featuredCount: number, width: number, height: number) {
  const cells = count + featuredCount * 3;
  const unusedAllowance = Math.max(featuredCount, Math.round(cells * 0.08));
  let best = { columns: 4, rows: Math.ceil(cells / 4), rowHeight: 0 };
  let bestScore = Number.NEGATIVE_INFINITY;
  for (let columns = 3; columns <= 10; columns++) {
    // Featured tiles are 2×2, so reserve enough rows for them to wrap.
    const featureRows =
      featuredCount === 0 ? 0 : 2 * Math.ceil(featuredCount / Math.floor(columns / 2));
    const rows = Math.max(featureRows, Math.ceil(cells / columns));
    if (rows > 12) continue;
    // Skip grids that would leave a conspicuous blank corner.
    const unused = columns * rows - cells;
    if (unused > unusedAllowance) continue;
    const cellWidth = (width - (columns - 1) * COLLAGE_GAP) / columns;
    const availableRowHeight = (height - (rows - 1) * COLLAGE_GAP) / rows;
    // Every tile keeps a portrait-ish cover; never stretch it into a strip.
    const rowHeight = Math.min(availableRowHeight, cellWidth / 0.55 + COLLAGE_CAPTION_H);
    const coverHeight = rowHeight - COLLAGE_CAPTION_H;
    if (coverHeight < 60) continue;
    const ratio = cellWidth / coverHeight;
    const area = cellWidth * coverHeight;
    const gridHeight = rows * rowHeight + (rows - 1) * COLLAGE_GAP;
    // Covers read best around 0.7; wide crops lose area weight.
    const ratioPenalty = Math.abs(ratio - 0.7) * 1.2 * area;
    // Prefer compositions that use the full height instead of floating in the middle.
    const slackPenalty = (height - gridHeight) * width * 0.3;
    const score = area - ratioPenalty - unused * 800 - slackPenalty;
    if (score > bestScore) {
      bestScore = score;
      best = { columns, rows, rowHeight };
    }
  }
  return best;
}

export function MonthlyEdition({ doc, design, palette: p, period }: Props) {
  const all = flattenWorks(doc);
  const shown = all;

  const featuredCount =
    design.layout === "b" ? 0 : design.layout === "c" ? 2 : design.layout === "d" ? 3 : 1;
  const collage = (() => {
    if (featuredCount === 0 || shown.length < 2 || shown.length > 36) return null;
    const favorite = shown.find((entry) => entry.work.title === doc.favorite);
    const ordered = favorite
      ? [favorite, ...shown.filter((entry) => entry !== favorite)]
      : shown;
    const count = Math.min(featuredCount, Math.max(1, ordered.length - 2));
    return {
      features: ordered.slice(0, count),
      rest: ordered.slice(count),
      grid: fitCollageGrid(shown.length, count, 1090, 1190),
    };
  })();

  const monthName = periodTitleEn(period);
  const titleChars = monthName.length;
  const titleSize = Math.max(
    40,
    Math.min(
      period.isAggregate ? 84 : 108,
      Math.floor(980 / Math.max(6, titleChars * 0.62)),
    ),
  );
  const counts = {
    books: doc.books.length,
    films: doc.films.length,
    music: doc.music.length,
  };

  const statBar = (
    <div
      style={{
        display: "flex",
        alignItems: "flex-end",
        gap: 0,
        padding: "15px 0 13px",
      }}
    >
      {(
        [
          ["books", counts.books],
          ["films", counts.films],
          ["music", counts.music],
        ] as const
      )
        .filter(([, value]) => value > 0)
        .map(([key, value], i) => (
        <div
          key={key}
          style={{
            flex: "0 0 128px",
            display: "flex",
            alignItems: "baseline",
            gap: 8,
            borderLeft: i === 0 ? "none" : `1px solid ${p.line}`,
            paddingLeft: i === 0 ? 0 : 22,
            marginLeft: i === 0 ? 0 : 22,
          }}
        >
          <span
            style={{
              fontFamily: SERIF,
              fontSize: 40,
              lineHeight: 1,
              color: p.ink,
              letterSpacing: "-0.02em",
            }}
          >
            {String(value).padStart(2, "0")}
          </span>
          <span>
            <span
              style={{
                display: "block",
                fontFamily: CN_SERIF,
                fontSize: 11,
                color: p.ink,
                letterSpacing: "0.18em",
              }}
            >
              {CATEGORY_META[key].cn}
            </span>
            <span style={micro(p, { fontSize: 7, letterSpacing: "0.18em" })}>
              {CATEGORY_META[key].en}
            </span>
          </span>
        </div>
      ))}
      <div style={{ flex: 1 }} />
      {doc.favorite ? (
        <div style={{ textAlign: "right", paddingBottom: 2 }}>
          <div style={micro(p, { fontSize: 7.5, letterSpacing: "0.2em" })}>本期最爱 · FAVORITE</div>
          <div
            style={{
              fontFamily: CN_SERIF,
              fontSize: 14,
              color: p.ink,
              marginTop: 5,
              letterSpacing: "0.08em",
            }}
          >
            {doc.favorite}
          </div>
        </div>
      ) : null}
    </div>
  );

  return (
    <Frame p={p}>
      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          padding: "62px 76px 50px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Masthead */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 6, height: 6, background: p.accent, display: "inline-block" }} />
            <span style={micro(p, { color: p.ink, fontSize: 9, letterSpacing: "0.3em" })}>
              MONTHLY JOURNAL
            </span>
          </div>
          <span style={micro(p, { fontSize: 8.5, letterSpacing: "0.26em" })}>
            BOOKS · FILMS · MUSIC
          </span>
          <span style={micro(p, { color: p.ink, fontSize: 9, letterSpacing: "0.26em" })}>
            VOL. {period.volLabel} — {period.yearLabel}
          </span>
        </div>
        <Rule p={p} style={{ marginTop: 13 }} />

        {/* Month */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 18,
            marginTop: 24,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              flexWrap: "wrap",
              gap: 22,
              minWidth: 0,
            }}
          >
            <span
              style={{
                fontFamily: SERIF,
                fontSize: titleSize,
                lineHeight: 0.84,
                letterSpacing: "-0.035em",
                color: p.ink,
                fontWeight: 500,
              }}
            >
              {monthName}
            </span>
          </div>
          <div style={{ textAlign: "right", paddingBottom: 6, maxWidth: 480, marginLeft: "auto" }}>
            <div
              style={{
                fontFamily: CN_SERIF,
                fontSize: 24,
                letterSpacing: "0.18em",
                color: p.ink,
                lineHeight: 1.4,
              }}
            >
              <SegmentedText text={periodLabelCn(period)} suffix="书影音记录" />
            </div>
            {doc.theme ? (
              <div
                style={{
                  fontFamily: CN_SERIF,
                  fontSize: 15,
                  letterSpacing: "0.12em",
                  color: p.soft,
                  marginTop: 9,
                  lineHeight: 1.5,
                }}
              >
                「{doc.theme}」
              </div>
            ) : null}
          </div>
        </div>

        {/* Cover composition */}
        <div
          style={{
            marginTop: 24,
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {shown.length === 0 ? (
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 24,
              }}
            >
              <div style={{ width: 44, height: 1, background: p.line }} />
              <div
                style={{
                  fontFamily: SERIF,
                  fontSize: 72,
                  lineHeight: 1,
                  letterSpacing: "-0.04em",
                  color: p.line,
                }}
              >
                00
              </div>
              <div
                style={{
                  fontFamily: CN_SERIF,
                  fontSize: 17,
                  letterSpacing: "0.26em",
                  color: p.ink,
                  textAlign: "center",
                }}
              >
                这个月还没有记录
              </div>
              <div style={micro(p, { fontSize: 7.5, letterSpacing: "0.24em" })}>
                NO ENTRIES YET — ADD YOUR FIRST WORK
              </div>
              <div style={{ width: 44, height: 1, background: p.line }} />
            </div>
          ) : collage ? (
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
                  gridTemplateColumns: `repeat(${collage.grid.columns}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${collage.grid.rows}, ${Math.round(collage.grid.rowHeight)}px)`,
                  gap: COLLAGE_GAP,
                }}
              >
              {collage.features.map((entry, i) => (
                <div
                  key={entry.work.id}
                  style={{
                    gridColumn: "span 2",
                    gridRow: "span 2",
                    minHeight: 0,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: tileJustify(entry.category),
                  }}
                >
                  <TileCover entry={entry} p={p} />
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: 10,
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <Caption
                        index={String(i + 1).padStart(2, "0")}
                        title={entry.work.title}
                        meta={`${CATEGORY_META[entry.category].en} — ${entry.work.creator || "—"}`}
                        p={p}
                        featured
                      />
                    </div>
                    <div
                      style={{
                        ...micro(p, { fontSize: 8 }),
                        paddingTop: 12,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        flex: "none",
                      }}
                    >
                      {entry.work.rating ? (
                        <>
                          <RatingMarks value={entry.work.rating} p={p} size={4} />
                          <span style={micro(p, { fontSize: 8, letterSpacing: "0.1em" })}>
                            {formatRating(entry.work.rating)}
                          </span>
                        </>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}

              {collage.rest.map((entry, i) => (
                <div
                  key={entry.work.id}
                  style={{
                    minHeight: 0,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: tileJustify(entry.category),
                  }}
                >
                  <TileCover entry={entry} p={p} />
                  <Caption
                    index={String(collage.features.length + i + 1).padStart(2, "0")}
                    title={entry.work.title}
                    meta={`${CATEGORY_META[entry.category].cn} · ${entry.work.creator || "—"}`}
                    p={p}
                    compact={shown.length > 18}
                  />
                </div>
              ))}
              </div>
            </div>
          ) : shown.length === 1 ? (
            (() => {
              const entry = shown[0];
              return (
                <div
                  style={{
                    flex: 1,
                    minHeight: 0,
                    display: "flex",
                    alignItems: "center",
                    gap: 62,
                  }}
                >
                  <Cover
                    work={entry.work}
                    p={p}
                    fit={entry.category === "music" ? "contain" : "cover"}
                    style={
                      entry.category === "music"
                        ? { width: 560, height: 560, flex: "none" }
                        : { width: 470, height: 680, flex: "none" }
                    }
                  />
                  <div style={{ flex: 1, minWidth: 0, paddingBottom: 6 }}>
                    <div style={micro(p, { fontSize: 8, letterSpacing: "0.26em" })}>
                      {CATEGORY_META[entry.category].en} — NO. 01
                    </div>
                    <div
                      style={{
                        fontFamily: CN_SERIF,
                        fontSize: 42,
                        lineHeight: 1.32,
                        letterSpacing: "0.02em",
                        color: p.ink,
                        marginTop: 18,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {entry.work.title || "未命名"}
                    </div>
                    <div
                      style={{
                        ...micro(p, { fontSize: 9, letterSpacing: "0.2em" }),
                        marginTop: 14,
                      }}
                    >
                      {entry.work.creator || "—"}
                      {entry.work.year ? ` · ${entry.work.year}` : ""}
                    </div>
                    {entry.work.rating ? (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          marginTop: 22,
                        }}
                      >
                        <RatingMarks value={entry.work.rating} p={p} size={5} />
                        <span style={{ fontFamily: SERIF, fontSize: 17, color: p.ink }}>
                          {formatRating(entry.work.rating)}
                        </span>
                        <span style={micro(p, { fontSize: 7.5 })}>/ 10</span>
                      </div>
                    ) : null}
                    {entry.work.note ? (
                      <>
                        <Rule p={p} style={{ marginTop: 26 }} />
                        <div
                          style={{
                            fontFamily: CN_SANS,
                            fontSize: 14,
                            lineHeight: 1.95,
                            letterSpacing: "0.04em",
                            color: p.soft,
                            marginTop: 18,
                            display: "-webkit-box",
                            WebkitLineClamp: 4,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                          }}
                        >
                          {entry.work.note}
                        </div>
                      </>
                    ) : null}
                  </div>
                </div>
              );
            })()
          ) : (
            (() => {
              const n = shown.length;
              const aggregate = period.isAggregate;
              const dense = n > (aggregate ? 10 : 12);
              const minimal = n > (aggregate ? 14 : 18);
              const captionH = minimal ? 0 : dense ? 26 : 46;
              const gapX = dense ? 14 : 20;
              const gapY = dense ? 18 : 28;
              const { columns, rows, rowHeight, cellWidth } = fitCoverGrid({
                count: n,
                width: 1090,
                height: 1190,
                gapX,
                gapY,
                captionH,
                maxColumns: aggregate ? 10 : 6,
                maxRows: aggregate ? 12 : 8,
                maxRowHeight: n <= 3 ? 620 : n <= 6 ? 520 : n <= 10 ? 440 : 360,
              });
              return (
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
                      justifyContent: "center",
                      gridTemplateColumns: `repeat(${columns}, ${Math.round(cellWidth)}px)`,
                      gridTemplateRows: `repeat(${rows}, ${Math.round(rowHeight)}px)`,
                      columnGap: gapX,
                      rowGap: gapY,
                    }}
                  >
                    {shown.map((entry, i) => (
                      <div
                        key={entry.work.id}
                        style={{
                          minWidth: 0,
                          minHeight: 0,
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: tileJustify(entry.category),
                        }}
                      >
                        <TileCover entry={entry} p={p} />
                        <Caption
                          index={String(i + 1).padStart(2, "0")}
                          title={entry.work.title}
                          meta={`${CATEGORY_META[entry.category].cn} · ${entry.work.creator || "—"}`}
                          p={p}
                          compact={dense}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()
          )}
        </div>

        {/* Footer */}
        <div style={{ marginTop: 18, flex: "none" }}>
          <Rule p={p} />
          {statBar}
        </div>
      </div>
    </Frame>
  );
}
