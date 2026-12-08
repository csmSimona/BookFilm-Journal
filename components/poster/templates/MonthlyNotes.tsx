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
  SegmentedText,
  micro,
  formatRating,
} from "../shared";

interface Props {
  doc: JournalDoc;
  design: JournalDesign;
  palette: Palette;
  period: PeriodInfo;
}

export function MonthlyNotes({ doc, design, palette: p, period }: Props) {
  const all = flattenWorks(doc);
  const dense = design.layout === "b" || all.length > 10;
  const ultra = all.length > 18;
  const shown = all;

  const titleText = period.mode === "custom" ? periodTitleEn(period) : period.big;
  const titleChars = titleText.length;
  const titleSize = Math.max(
    44,
    Math.min(
      period.isAggregate ? 180 : 210,
      Math.floor(660 / Math.max(6, titleChars * 0.62)),
    ),
  );

  const sections = (["books", "films", "music"] as const)
    .map((category) => ({
      category,
      items: shown.filter((e) => e.category === category),
    }))
    .filter((s) => s.items.length > 0);

  // Split into two columns once a period collects a large number of works.
  const columnCount = shown.length > 16 ? 2 : 1;
  const rowsPerColumn = Math.max(
    1,
    Math.ceil((shown.length + sections.length * 0.8) / columnCount),
  );
  const rowHeight = Math.max(
    18,
    Math.min(98, (1000 - (sections.length * 46) / columnCount) / rowsPerColumn),
  );
  const rowPad = Math.round(Math.max(3, Math.min(16, rowHeight * 0.16)));
  const coverH = Math.max(14, Math.round(rowHeight - rowPad * 2));
  const coverW = Math.round(coverH * 0.72);

  return (
    <Frame p={p}>
      <div
        style={{
          position: "absolute",
          right: 30,
          top: 300,
          writingMode: "vertical-rl",
          ...micro(p, { fontSize: 7.5, letterSpacing: "0.42em", opacity: 0.75 }),
          pointerEvents: "none",
        }}
      >
        A MONTHLY RECORD OF SMALL PLEASURES
      </div>

      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          padding: "62px 82px 52px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 6, height: 6, background: p.accent, display: "inline-block" }} />
            <span style={micro(p, { color: p.ink, fontSize: 9, letterSpacing: "0.32em" })}>
              MONTHLY NOTES
            </span>
          </div>
          <span style={micro(p, { fontSize: 8.5, letterSpacing: "0.28em" })}>
            书 · 影 · 音 — {period.rangeText}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 24,
            marginTop: 16,
          }}
        >
          <div style={{ maxWidth: 680, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "flex-end", flexWrap: "wrap", gap: 26 }}>
              <span
                style={{
                  fontFamily: SERIF,
                  fontSize: titleSize,
                  lineHeight: 0.9,
                  letterSpacing: "-0.055em",
                  color: p.ink,
                  fontWeight: 500,
                }}
              >
                {titleText}
              </span>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                flexWrap: "wrap",
                gap: 16,
                marginTop: 22,
              }}
            >
              {period.mode !== "custom" ? (
                <span
                  style={{
                    fontFamily: SERIF,
                    fontSize: period.isAggregate ? 22 : 30,
                    letterSpacing: "0.1em",
                    color: p.ink,
                    lineHeight: 1,
                  }}
                >
                  {period.en}
                </span>
              ) : null}
              <span
                style={{
                  fontFamily: CN_SERIF,
                  fontSize: 19,
                  letterSpacing: "0.3em",
                  color: p.soft,
                }}
              >
                <SegmentedText text={periodLabelCn(period)} suffix="书影音记录" />
              </span>
            </div>
          </div>
          {doc.theme ? (
            <div style={{ textAlign: "right", paddingBottom: 8, maxWidth: 300 }}>
              <div style={micro(p, { fontSize: 7.5, letterSpacing: "0.24em" })}>
                {period.isAggregate ? "THEME OF THE PERIOD" : "THEME OF THE MONTH"}
              </div>
              <div
                style={{
                  fontFamily: CN_SERIF,
                  fontSize: 17,
                  letterSpacing: "0.12em",
                  color: p.ink,
                  marginTop: 8,
                  lineHeight: 1.6,
                }}
              >
                「{doc.theme}」
              </div>
            </div>
          ) : null}
        </div>

        <Rule p={p} style={{ marginTop: 24 }} />

        <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          {sections.length === 0 ? (
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 22,
              }}
            >
              <div style={{ width: 44, height: 1, background: p.line }} />
              <div
                style={{
                  fontFamily: CN_SERIF,
                  fontSize: 20,
                  letterSpacing: "0.3em",
                  color: p.ink,
                }}
              >
                这个月还没有记录
              </div>
              <div style={micro(p, { fontSize: 7.5, letterSpacing: "0.28em" })}>
                NO ENTRIES YET — BEGIN WITH ONE LINE
              </div>
              <div style={{ width: 44, height: 1, background: p.line }} />
            </div>
          ) : (
            <div
              style={{
                flex: 1,
                minHeight: 0,
                columnCount,
                columnGap: 36,
              }}
            >
              {sections.map(({ category, items }) => (
                <div key={category} style={{ marginTop: dense ? 14 : 24 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "baseline",
                      justifyContent: "space-between",
                      paddingBottom: 7,
                      borderBottom: `1px solid ${p.line}`,
                      breakAfter: "avoid",
                    }}
                  >
                  <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                    <span
                      style={{
                        fontFamily: SANS,
                        fontSize: 8.5,
                        letterSpacing: "0.16em",
                        color: p.accent,
                      }}
                    >
                      {CATEGORY_META[category].index}
                    </span>
                    <span
                      style={{
                        fontFamily: CN_SERIF,
                        fontSize: dense ? 13 : 14,
                        letterSpacing: "0.24em",
                        color: p.ink,
                      }}
                    >
                      {CATEGORY_META[category].cn}
                    </span>
                    <span style={micro(p, { fontSize: 7, letterSpacing: "0.22em" })}>
                      {CATEGORY_META[category].en}
                    </span>
                  </div>
                  <span style={micro(p, { fontSize: 7.5, letterSpacing: "0.18em" })}>
                    {String(items.length).padStart(2, "0")} {CATEGORY_META[category].unit}
                  </span>
                </div>

                {items.map(({ work }) => (
                  <div
                    key={work.id}
                    style={{
                      display: "flex",
                      gap: dense ? 12 : 15,
                      alignItems: "flex-start",
                      padding: `${rowPad}px 0`,
                      borderBottom: `1px solid ${p.line}`,
                      breakInside: "avoid",
                    }}
                  >
                    <Cover
                      work={work}
                      p={p}
                      fit={category === "music" ? "contain" : "cover"}
                      style={{
                        width: category === "music" ? coverH : coverW,
                        height: coverH,
                        flex: "none",
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "baseline", gap: 9 }}>
                        <span
                          style={{
                            fontFamily: CN_SERIF,
                            fontSize: dense ? 13.5 : 17,
                            letterSpacing: "0.02em",
                            color: p.ink,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {work.title || "未命名"}
                        </span>
                        <span
                          style={{
                            ...micro(p, { fontSize: 7, letterSpacing: "0.14em" }),
                            flex: "none",
                          }}
                        >
                          {work.creator || "—"}
                          {work.year ? ` · ${work.year}` : ""}
                        </span>
                      </div>
                      {work.note && !ultra ? (
                        <div
                          style={{
                            fontFamily: CN_SANS,
                            fontSize: dense ? 9.5 : 11,
                            lineHeight: 1.65,
                            color: p.soft,
                            marginTop: dense ? 3 : 5,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {work.note}
                        </div>
                      ) : null}
                    </div>
                    {work.rating ? (
                      <div
                        style={{
                          flex: "none",
                          fontFamily: SERIF,
                          fontSize: dense ? 13 : 15,
                          color: p.ink,
                          paddingTop: 2,
                          letterSpacing: "0.02em",
                        }}
                      >
                        {formatRating(work.rating)}
                        <span style={{ fontSize: 8, color: p.soft, letterSpacing: "0.08em" }}>/10</span>
                      </div>
                    ) : null}
                  </div>
                ))}
                </div>
              ))}
            </div>
          )}
          <div style={{ marginTop: "auto", paddingTop: 26, flex: "none" }}>
            <Rule p={p} />
            <div style={{ display: "flex", alignItems: "flex-end", padding: "14px 0 15px" }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 10, paddingRight: 30 }}>
                <span
                  style={{
                    fontFamily: SERIF,
                    fontSize: 52,
                    lineHeight: 0.9,
                    letterSpacing: "-0.02em",
                    color: p.ink,
                  }}
                >
                  {String(
                    doc.books.length + doc.films.length + doc.music.length,
                  ).padStart(2, "0")}
                </span>
                <span style={micro(p, { fontSize: 7.5, letterSpacing: "0.2em" })}>
                  件作品
                  <br />
                  IN TOTAL
                </span>
              </div>
              {(
                [
                  ["books", doc.books.length],
                  ["films", doc.films.length],
                  ["music", doc.music.length],
                ] as const
              )
                .filter(([, value]) => value > 0)
                .map(([key, value]) => (
                <div
                  key={key}
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    gap: 7,
                    padding: "0 26px",
                    borderLeft: `1px solid ${p.line}`,
                  }}
                >
                  <span
                    style={{
                      fontFamily: SERIF,
                      fontSize: 28,
                      lineHeight: 1,
                      color: p.ink,
                    }}
                  >
                    {String(value).padStart(2, "0")}
                  </span>
                  <span style={micro(p, { fontSize: 7, letterSpacing: "0.16em" })}>
                    {CATEGORY_META[key].cn} {CATEGORY_META[key].en}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ marginTop: 20, flex: "none" }}>
          <Rule p={p} />
          {doc.favorite ? (
            <>
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "flex-end",
                  gap: 36,
                  paddingTop: dense ? 14 : 18,
                }}
              >
                <div style={{ textAlign: "right", flex: "none" }}>
                  <div style={micro(p, { fontSize: 7, letterSpacing: "0.2em" })}>FAVORITE</div>
                  <div
                    style={{
                      fontFamily: CN_SERIF,
                      fontSize: 12,
                      letterSpacing: "0.08em",
                      color: p.ink,
                      marginTop: 5,
                    }}
                  >
                    {doc.favorite}
                  </div>
                </div>
              </div>
              <Rule p={p} style={{ marginTop: 14 }} />
            </>
          ) : null}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingTop: 10,
            }}
          >
            <span style={micro(p, { fontSize: 7.5, letterSpacing: "0.24em" })}>
              MONTHLY JOURNAL — NOTES
            </span>
            <span style={micro(p, { fontSize: 7.5, letterSpacing: "0.24em" })}>
              VOL. {period.volLabel} / {period.yearLabel}
            </span>
          </div>
        </div>
      </div>
    </Frame>
  );
}
