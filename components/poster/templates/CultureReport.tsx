import { CATEGORY_META, flattenWorks } from "@/lib/types";
import type { JournalDesign, JournalDoc, Palette, PeriodInfo } from "@/lib/types";
import { periodLabelCn, periodTitleCn, periodTitleEn } from "@/lib/period";
import {
  CN_SANS,
  CN_SERIF,
  Cover,
  Frame,
  Rule,
  SANS,
  SERIF,
  formatRating,
  micro,
} from "../shared";

interface Props {
  doc: JournalDoc;
  design: JournalDesign;
  palette: Palette;
  period: PeriodInfo;
}

type Entry = ReturnType<typeof flattenWorks>[number];

function average(entries: Entry[]) {
  const rated = entries.filter((entry) => typeof entry.work.rating === "number");
  if (!rated.length) return null;
  return rated.reduce((sum, entry) => sum + (entry.work.rating ?? 0), 0) / rated.length;
}

function avgLabel(entries: Entry[]) {
  const avg = average(entries);
  return avg === null ? "—" : avg.toFixed(1);
}

const RATING_BUCKETS = ["5.0", "4.5", "4.0", "3.5", "3.0 以下"];

function ratingBuckets(all: Entry[]) {
  const counts = [0, 0, 0, 0, 0];
  all.forEach((entry) => {
    const rating = entry.work.rating;
    if (typeof rating !== "number") return;
    if (rating >= 5) counts[0]++;
    else if (rating >= 4.5) counts[1]++;
    else if (rating >= 4) counts[2]++;
    else if (rating >= 3.5) counts[3]++;
    else counts[4]++;
  });
  return counts;
}

export function CultureReport({ doc, design, palette: p, period }: Props) {
  const all = flattenWorks(doc);
  const total = all.length;
  const rated = all.filter((entry) => typeof entry.work.rating === "number");
  const overallAvg =
    rated.length > 0
      ? rated.reduce((sum, entry) => sum + (entry.work.rating ?? 0), 0) / rated.length
      : null;
  const buckets = ratingBuckets(all);
  const bucketMax = Math.max(1, ...buckets);

  const counts = {
    books: doc.books.length,
    films: doc.films.length,
    music: doc.music.length,
  };

  const sections = (["books", "films", "music"] as const).map((category) => {
    const entries = all.filter((entry) => entry.category === category);
    return { category, entries, avg: avgLabel(entries) };
  });

  const topEntry =
    rated.length > 0
      ? rated.reduce((a, b) => ((b.work.rating ?? 0) > (a.work.rating ?? 0) ? b : a), rated[0])
      : null;

  const header = (
    <div style={{ flex: "none" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <span style={{ width: 7, height: 7, background: p.accent, display: "inline-block" }} />
          <span
            style={{
              fontFamily: SANS,
              fontSize: 9,
              fontWeight: 600,
              letterSpacing: "0.34em",
              color: p.ink,
            }}
          >
            CULTURE REPORT
          </span>
        </div>
        <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.24em" })}>
          DATA OF BOOKS, FILMS & MUSIC
        </span>
        <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.22em" })}>
          {period.rangeText}
        </span>
      </div>
      <Rule p={p} style={{ marginTop: 12 }} />
    </div>
  );

  const footer = (
    <div
      style={{
        flex: "none",
        marginTop: 16,
        paddingTop: 10,
        borderTop: `1px solid ${p.ink}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
      }}
    >
      <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.22em" })}>
        CULTURE REPORT · {periodLabelCn(period)}
      </span>
      <span
        style={{
          fontFamily: CN_SANS,
          fontSize: 7.5,
          letterSpacing: "0.16em",
          color: p.accent,
        }}
      >
        {doc.favorite ? `TOP RATED · ${doc.favorite}` : "COMPILED FROM A PERSONAL ARCHIVE"}
      </span>
      <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.2em" })}>
        VOL. {period.volLabel} / {period.yearLabel}
      </span>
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
          padding: "52px 66px 42px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {header}

        {design.layout === "b" ? (
          /* Minimal list */
          <div style={{ flex: 1, minHeight: 0, marginTop: 26, display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "space-between",
                gap: 30,
                paddingBottom: 22,
              }}
            >
              <div>
                <div style={micro(p, { fontSize: 7, letterSpacing: "0.28em" })}>THE PERIOD</div>
                <div
                  style={{
                    fontFamily: CN_SERIF,
                    fontSize: 52,
                    letterSpacing: "0.14em",
                    lineHeight: 1.25,
                    color: p.ink,
                    marginTop: 8,
                  }}
                >
                  {periodTitleCn(period)}
                </div>
                <div
                  style={{
                    fontFamily: SERIF,
                    fontSize: 14,
                    letterSpacing: "0.22em",
                    color: p.soft,
                    marginTop: 6,
                  }}
                >
                  {periodTitleEn(period)} · 阅读 / 观影 / 音乐
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div
                  style={{
                    fontFamily: SANS,
                    fontSize: 150,
                    fontWeight: 300,
                    lineHeight: 0.82,
                    letterSpacing: "-0.06em",
                    color: p.ink,
                  }}
                >
                  {String(total).padStart(2, "0")}
                </div>
                <div style={{ ...micro(p, { fontSize: 7, letterSpacing: "0.24em" }), marginTop: 8 }}>
                  WORKS IN TOTAL · 件作品
                </div>
              </div>
            </div>

            <div style={{ borderTop: `2px solid ${p.ink}` }} />

            <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
              {sections.map(({ category, entries, avg }) => (
                <div
                  key={category}
                  style={{
                    flex: "1 1 0",
                    minHeight: 0,
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "baseline",
                      justifyContent: "space-between",
                      gap: 16,
                      padding: "12px 0 6px",
                      borderBottom: `1px solid ${p.line}`,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                      <span
                        style={{
                          fontFamily: SANS,
                          fontSize: 7,
                          letterSpacing: "0.16em",
                          color: p.accent,
                        }}
                      >
                        {CATEGORY_META[category].index}
                      </span>
                      <span
                        style={{
                          fontFamily: CN_SERIF,
                          fontSize: 15,
                          letterSpacing: "0.22em",
                          color: p.ink,
                        }}
                      >
                        {CATEGORY_META[category].cn}
                      </span>
                      <span style={micro(p, { fontSize: 6, letterSpacing: "0.2em" })}>
                        {CATEGORY_META[category].en}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
                      <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.14em" })}>
                        AVG {avg}
                      </span>
                      <span style={{ fontFamily: SANS, fontSize: 13, color: p.ink }}>
                        {String(entries.length).padStart(2, "0")}
                      </span>
                    </div>
                  </div>
                  <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
                    {entries.map((entry, i) => (
                      <div
                        key={entry.work.id}
                        style={{
                          flex: "1 1 0",
                          minHeight: 0,
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                          borderBottom: `1px solid ${p.line}`,
                          overflow: "hidden",
                        }}
                      >
                        <span
                          style={{
                            fontFamily: SANS,
                            fontSize: 8,
                            letterSpacing: "0.08em",
                            color: p.soft,
                            width: 20,
                            flex: "none",
                          }}
                        >
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span
                          style={{
                            fontFamily: CN_SERIF,
                            fontSize: 14,
                            letterSpacing: "0.03em",
                            color: p.ink,
                            flex: 1,
                            minWidth: 0,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {entry.work.title || "未命名"}
                        </span>
                        <span
                          style={{
                            ...micro(p, { fontSize: 6.5, letterSpacing: "0.12em" }),
                            flex: "none",
                            maxWidth: 220,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {entry.work.creator || "—"}
                          {entry.work.year ? ` · ${entry.work.year}` : ""}
                        </span>
                        <span
                          style={{
                            fontFamily: SERIF,
                            fontSize: 12,
                            color: p.ink,
                            width: 36,
                            textAlign: "right",
                            flex: "none",
                          }}
                        >
                          {formatRating(entry.work.rating)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Dashboard */
          <div style={{ flex: 1, minHeight: 0, marginTop: 22, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 34, paddingBottom: 18 }}>
              <div>
                <div style={micro(p, { fontSize: 7, letterSpacing: "0.28em" })}>TOTAL WORKS</div>
                <div
                  style={{
                    fontFamily: SANS,
                    fontSize: 168,
                    fontWeight: 300,
                    lineHeight: 0.8,
                    letterSpacing: "-0.07em",
                    color: p.ink,
                    marginTop: 6,
                  }}
                >
                  {String(total).padStart(2, "0")}
                </div>
              </div>
              <div style={{ flex: 1, paddingBottom: 10 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    gap: 18,
                    borderBottom: `1px solid ${p.line}`,
                    paddingBottom: 8,
                  }}
                >
                  <span
                    style={{
                      fontFamily: CN_SERIF,
                      fontSize: 26,
                      letterSpacing: "0.16em",
                      color: p.ink,
                    }}
                  >
                    {periodTitleCn(period)}
                  </span>
                  <span style={{ ...micro(p, { fontSize: 6.5, letterSpacing: "0.2em" }) }}>
                    {periodTitleEn(period)}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 34, marginTop: 12 }}>
                  <div>
                    <div style={{ fontFamily: SANS, fontSize: 26, lineHeight: 1, color: p.ink }}>
                      {overallAvg === null ? "—" : overallAvg.toFixed(1)}
                    </div>
                    <div style={{ ...micro(p, { fontSize: 6, letterSpacing: "0.18em" }), marginTop: 4 }}>
                      AVG. RATING
                    </div>
                  </div>
                  <div>
                    <div style={{ fontFamily: SANS, fontSize: 26, lineHeight: 1, color: p.ink }}>
                      {String(rated.length).padStart(2, "0")}
                    </div>
                    <div style={{ ...micro(p, { fontSize: 6, letterSpacing: "0.18em" }), marginTop: 4 }}>
                      RATED ITEMS
                    </div>
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontFamily: CN_SERIF,
                        fontSize: 16,
                        lineHeight: 1.3,
                        color: p.ink,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        maxWidth: 340,
                      }}
                    >
                      {topEntry ? topEntry.work.title : "—"}
                    </div>
                    <div style={{ ...micro(p, { fontSize: 6, letterSpacing: "0.18em" }), marginTop: 5 }}>
                      HIGHEST RATED
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ borderTop: `2px solid ${p.ink}` }} />

            <div style={{ display: "flex", borderBottom: `1px solid ${p.line}` }}>
              {sections.map(({ category, entries, avg }, i) => (
                <div
                  key={category}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: "16px 22px 16px",
                    borderLeft: i === 0 ? "none" : `1px solid ${p.line}`,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                      <span
                        style={{
                          fontFamily: SANS,
                          fontSize: 6.5,
                          letterSpacing: "0.14em",
                          color: p.accent,
                        }}
                      >
                        {CATEGORY_META[category].index}
                      </span>
                      <span
                        style={{
                          fontFamily: CN_SERIF,
                          fontSize: 13,
                          letterSpacing: "0.2em",
                          color: p.ink,
                        }}
                      >
                        {CATEGORY_META[category].cn}
                      </span>
                      <span style={micro(p, { fontSize: 5.5, letterSpacing: "0.18em" })}>
                        {CATEGORY_META[category].en}
                      </span>
                    </div>
                    <span style={micro(p, { fontSize: 6, letterSpacing: "0.14em" })}>AVG {avg}</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "flex-end", gap: 8, marginTop: 8 }}>
                    <span
                      style={{
                        fontFamily: SANS,
                        fontSize: 54,
                        fontWeight: 300,
                        lineHeight: 0.9,
                        letterSpacing: "-0.04em",
                        color: p.ink,
                      }}
                    >
                      {String(entries.length).padStart(2, "0")}
                    </span>
                    <span
                      style={{
                        ...micro(p, { fontSize: 6, letterSpacing: "0.14em" }),
                        paddingBottom: 4,
                      }}
                    >
                      {CATEGORY_META[category].unit}
                    </span>
                  </div>
                  <div
                    style={{
                      height: 3,
                      background: p.line,
                      marginTop: 10,
                      position: "relative",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: `${(average(entries) ?? 0) * 20}%`,
                        background: p.accent,
                      }}
                    />
                  </div>
                  <div style={{ display: "flex", gap: 5, marginTop: 12, flexWrap: "wrap" }}>
                    {entries.slice(0, 5).map((entry) => (
                      <Cover
                        key={entry.work.id}
                        work={entry.work}
                        p={p}
                        fit={entry.category === "music" ? "contain" : "cover"}
                        style={{ width: 40, height: 54, flex: "none" }}
                      />
                    ))}
                    {entries.length > 5 ? (
                      <div
                        style={{
                          width: 40,
                          height: 54,
                          flex: "none",
                          border: `1px solid ${p.line}`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontFamily: SANS,
                          fontSize: 8,
                          color: p.soft,
                        }}
                      >
                        +{entries.length - 5}
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ flex: 1, minHeight: 0, display: "flex", gap: 26, paddingTop: 22 }}>
              <div style={{ flex: 1.5, minWidth: 0, display: "flex", flexDirection: "column" }}>
                <div style={{ ...micro(p, { fontSize: 6.5, letterSpacing: "0.24em" }) }}>
                  RATING DISTRIBUTION · 评分分布
                </div>
                <div
                  style={{
                    flex: 1,
                    minHeight: 0,
                    display: "flex",
                    alignItems: "flex-end",
                    gap: 18,
                    paddingTop: 16,
                  }}
                >
                  {buckets.map((value, i) => (
                    <div
                      key={RATING_BUCKETS[i]}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        height: "100%",
                        justifyContent: "flex-end",
                      }}
                    >
                      <span
                        style={{
                          fontFamily: SANS,
                          fontSize: 9,
                          color: value ? p.ink : p.soft,
                          marginBottom: 5,
                        }}
                      >
                        {value}
                      </span>
                      <div
                        style={{
                          width: "100%",
                          maxWidth: 64,
                          height: Math.max(4, Math.round((value / bucketMax) * 230)),
                          background: value ? p.accent : p.line,
                          opacity: value ? 0.9 : 0.6,
                        }}
                      />
                      <span
                        style={{
                          ...micro(p, { fontSize: 6, letterSpacing: "0.06em" }),
                          marginTop: 6,
                        }}
                      >
                        {RATING_BUCKETS[i]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  flex: 1,
                  minWidth: 0,
                  borderLeft: `1px solid ${p.line}`,
                  paddingLeft: 24,
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div style={{ ...micro(p, { fontSize: 6.5, letterSpacing: "0.24em" }) }}>
                  DATA NOTES · 数据注记
                </div>
                <div style={{ flex: 1, display: "flex", flexDirection: "column", marginTop: 10 }}>
                  {[
                    ["总作品数", `${total} 件`],
                    ["平均评分", overallAvg === null ? "—" : `${overallAvg.toFixed(2)} / 5`],
                    ["评分数", `${rated.length} 件`],
                    ["书 / 影 / 音", `${counts.books} / ${counts.films} / ${counts.music}`],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      style={{
                        display: "flex",
                        alignItems: "baseline",
                        justifyContent: "space-between",
                        gap: 12,
                        padding: "7px 0",
                        borderBottom: `1px solid ${p.line}`,
                      }}
                    >
                      <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.14em" })}>
                        {label}
                      </span>
                      <span style={{ fontFamily: CN_SANS, fontSize: 10, color: p.ink }}>{value}</span>
                    </div>
                  ))}
                  {doc.theme ? (
                    <div style={{ marginTop: 14 }}>
                      <div style={micro(p, { fontSize: 6, letterSpacing: "0.18em" })}>THEME</div>
                      <div
                        style={{
                          fontFamily: CN_SERIF,
                          fontSize: 13,
                          letterSpacing: "0.1em",
                          color: p.ink,
                          marginTop: 6,
                          lineHeight: 1.6,
                        }}
                      >
                        「{doc.theme}」
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        )}

        {footer}
      </div>
    </Frame>
  );
}
