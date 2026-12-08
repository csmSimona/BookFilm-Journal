import { CATEGORY_META, flattenWorks, isFavoriteSpecial } from "@/lib/types";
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

type Entry = ReturnType<typeof flattenWorks>[number];

function ThemeBlock({ doc, p, compact }: { doc: JournalDoc; p: Palette; compact?: boolean }) {
  if (!doc.theme && !doc.summary) return null;
  return (
    <div
      style={{
        flex: "none",
        borderLeft: `2px solid ${p.accent}`,
        paddingLeft: 14,
        marginBottom: compact ? 14 : 20,
      }}
    >
      <div style={micro(p, { fontSize: 6.5, letterSpacing: "0.26em" })}>THEME OF THE MONTH</div>
      {doc.theme ? (
        <div
          style={{
            fontFamily: CN_SERIF,
            fontSize: compact ? 15 : 19,
            letterSpacing: "0.1em",
            lineHeight: 1.55,
            color: p.ink,
            marginTop: 7,
          }}
        >
          「{doc.theme}」
        </div>
      ) : null}
      {doc.summary ? (
        <div
          style={{
            fontFamily: CN_SANS,
            fontSize: 10,
            lineHeight: 1.85,
            letterSpacing: "0.04em",
            color: p.soft,
            marginTop: 7,
            display: "-webkit-box",
            WebkitLineClamp: compact ? 2 : 3,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {doc.summary}
        </div>
      ) : null}
    </div>
  );
}

function Hero({ entry, p }: { entry: Entry; p: Palette }) {
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
        <Cover
          work={entry.work}
          p={p}
          fit={entry.category === "music" ? "contain" : "cover"}
          style={{ width: "100%", height: "100%", border: "none" }}
        />
      </div>
      <div style={{ flex: "none", paddingTop: 16 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
          <span style={{ ...micro(p, { fontSize: 7, letterSpacing: "0.2em" }), color: p.accent }}>
            {CATEGORY_META[entry.category].en}
          </span>
          <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.16em" })}>
            FEATURED · 本期主推
          </span>
        </div>
        <div
          style={{
            fontFamily: CN_SERIF,
            fontSize: 32,
            letterSpacing: "0.04em",
            lineHeight: 1.35,
            color: p.ink,
            marginTop: 8,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {entry.work.title || "未命名"}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: 16,
            marginTop: 8,
          }}
        >
          <span style={{ ...micro(p, { fontSize: 8, letterSpacing: "0.16em" }) }}>
            {entry.work.creator || "—"}
            {entry.work.year ? ` · ${entry.work.year}` : ""}
          </span>
          <span style={{ fontFamily: SERIF, fontSize: 17, color: p.ink }}>
            {formatRating(entry.work.rating)}
            <span style={{ fontSize: 9, color: p.soft }}> / 10</span>
          </span>
        </div>
        {entry.work.note ? (
          <div
            style={{
              fontFamily: CN_SANS,
              fontSize: 12,
              lineHeight: 1.9,
              letterSpacing: "0.04em",
              color: p.soft,
              marginTop: 12,
              display: "-webkit-box",
              WebkitLineClamp: 3,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {entry.work.note}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function MonthlyMagazine({ doc, design, palette: p, period }: Props) {
  const all = flattenWorks(doc);
  const favorite =
    all.find((entry) => entry.work.title === doc.favorite) ??
    (isFavoriteSpecial(doc.favorite) ? null : all[0]) ??
    null;
  const rest = favorite ? all.filter((entry) => entry !== favorite) : [];

  const big = period.big || "11";
  const bigSize = Math.max(64, Math.min(190, Math.floor(760 / Math.max(2, big.length * 0.58))));

  const counts = {
    books: doc.books.length,
    films: doc.films.length,
    music: doc.music.length,
  };

  const footer = (
    <div style={{ flex: "none", marginTop: 20 }}>
      <Rule p={p} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingTop: 11,
        }}
      >
        <span style={micro(p, { fontSize: 7, letterSpacing: "0.24em" })}>
          {periodLabelCn(period)} · {all.length} WORKS
        </span>
        <span style={micro(p, { fontSize: 7, letterSpacing: "0.22em" })}>
          书 {String(counts.books).padStart(2, "0")} / 影 {String(counts.films).padStart(2, "0")} /
          音 {String(counts.music).padStart(2, "0")}
        </span>
        <span style={micro(p, { fontSize: 7, letterSpacing: "0.24em" })}>
          VOL. {period.volLabel} — {period.yearLabel}
        </span>
      </div>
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
          padding: "60px 76px 46px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Masthead */}
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
          <span
            style={{
              fontFamily: SERIF,
              fontSize: 15,
              letterSpacing: "0.3em",
              color: p.ink,
            }}
          >
            MONTHLY EDITION
          </span>
          <span style={micro(p, { fontSize: 7, letterSpacing: "0.26em" })}>
            AN INDEPENDENT RECORD OF BOOKS, FILMS & MUSIC
          </span>
          <span style={micro(p, { color: p.ink, fontSize: 7, letterSpacing: "0.2em" })}>
            ISSUE {period.volLabel} / {period.yearLabel}
          </span>
        </div>
        <div style={{ height: 3, background: p.ink, marginTop: 12 }} />
        <Rule p={p} style={{ marginTop: 3 }} />

        {/* Big month */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 30,
            marginTop: 18,
            flex: "none",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-end", gap: 26, minWidth: 0 }}>
            <span
              style={{
                fontFamily: SERIF,
                fontSize: bigSize,
                lineHeight: 0.78,
                letterSpacing: "-0.05em",
                color: p.ink,
                fontWeight: 500,
                whiteSpace: "nowrap",
              }}
            >
              {big}
            </span>
            <div style={{ paddingBottom: 8, minWidth: 0 }}>
              <div
                style={{
                  fontFamily: CN_SERIF,
                  fontSize: 25,
                  letterSpacing: "0.18em",
                  color: p.ink,
                  lineHeight: 1.4,
                  whiteSpace: "nowrap",
                }}
              >
                <SegmentedText text={periodTitleCn(period)} suffix="刊" />
              </div>
              <div
                style={{
                  fontFamily: SERIF,
                  fontSize: 15,
                  fontStyle: "italic",
                  letterSpacing: "0.12em",
                  color: p.soft,
                  marginTop: 8,
                }}
              >
                {periodTitleEn(period)}
              </div>
            </div>
          </div>
          <div style={{ textAlign: "right", flex: "none", paddingBottom: 6 }}>
            <div style={micro(p, { fontSize: 6.5, letterSpacing: "0.28em" })}>
              {period.isAggregate ? "PERIOD IN REVIEW" : "THE MONTH IN REVIEW"}
            </div>
            <div
              style={{
                fontFamily: SERIF,
                fontSize: 34,
                lineHeight: 1,
                color: p.accent,
                marginTop: 6,
              }}
            >
              {String(all.length).padStart(2, "0")}
            </div>
            <div style={micro(p, { fontSize: 6.5, letterSpacing: "0.18em" })}>件作品</div>
          </div>
        </div>

        <Rule p={p} style={{ marginTop: 18 }} />

        {all.length === 0 || !favorite ? (
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 20,
            }}
          >
            <div style={{ fontFamily: SERIF, fontSize: 76, lineHeight: 1, color: p.line }}>00</div>
            <div style={{ fontFamily: CN_SERIF, fontSize: 18, letterSpacing: "0.28em", color: p.ink }}>
              本期尚未付印
            </div>
            <div style={micro(p, { fontSize: 7, letterSpacing: "0.26em" })}>
              NO STORIES YET — ADD YOUR FIRST WORK
            </div>
          </div>
        ) : design.layout === "b" ? (
          /* Contents page */
          <div style={{ flex: 1, minHeight: 0, marginTop: 22, display: "flex", gap: 34 }}>
            <div
              style={{
                flex: 1,
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
              }}
            >
              <div
                style={{
                  ...micro(p, { fontSize: 6.5, letterSpacing: "0.26em" }),
                  paddingBottom: 8,
                  borderBottom: `1px solid ${p.ink}`,
                  marginBottom: 4,
                }}
              >
                CONTENTS · 目录
              </div>
              <div style={{ flex: 1, minHeight: 0, display: "flex", gap: 30 }}>
                {(() => {
                  const contentColumns = all.length > 10 ? 2 : 1;
                  const perColumn = Math.ceil(all.length / contentColumns);
                  return Array.from({ length: contentColumns }, (_, ci) => (
                    <div
                      key={ci}
                      style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}
                    >
                      {all.slice(ci * perColumn, (ci + 1) * perColumn).map((entry, i) => (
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
                              fontFamily: SERIF,
                              fontSize: 19,
                              color: p.accent,
                              width: 26,
                              flex: "none",
                            }}
                          >
                            {String(ci * perColumn + i + 1).padStart(2, "0")}
                          </span>
                          <span
                            style={{
                              fontFamily: CN_SERIF,
                              fontSize: 16,
                              letterSpacing: "0.02em",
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
                              maxWidth: 150,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {CATEGORY_META[entry.category].cn} · {entry.work.creator || "—"}
                          </span>
                          <span
                            style={{
                              fontFamily: SERIF,
                              fontSize: 12,
                              color: p.soft,
                              flex: "none",
                              width: 28,
                              textAlign: "right",
                            }}
                          >
                            {formatRating(entry.work.rating)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ));
                })()}
              </div>
            </div>

            <div
              style={{
                width: 330,
                flex: "none",
                display: "flex",
                flexDirection: "column",
                minHeight: 0,
              }}
            >
              <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
                <Cover
                  work={favorite.work}
                  p={p}
                  fit={favorite.category === "music" ? "contain" : "cover"}
                  style={{ width: "100%", height: "100%" }}
                />
              </div>
              <div style={{ flex: "none", paddingTop: 12 }}>
                <div style={micro(p, { fontSize: 6.5, letterSpacing: "0.2em" })}>COVER STORY</div>
                <div
                  style={{
                    fontFamily: CN_SERIF,
                    fontSize: 19,
                    lineHeight: 1.45,
                    color: p.ink,
                    marginTop: 6,
                  }}
                >
                  {favorite.work.title || "未命名"}
                </div>
                <div style={{ ...micro(p, { fontSize: 7 }), marginTop: 6 }}>
                  {favorite.work.creator || "—"}
                </div>
                <ThemeBlock doc={doc} p={p} compact />
              </div>
            </div>
          </div>
        ) : (
          /* Feature spread */
          <div style={{ flex: 1, minHeight: 0, marginTop: 22, display: "flex", gap: 30 }}>
            <div style={{ width: 610, flex: "none", display: "flex" }}>
              <Hero entry={favorite} p={p} />
            </div>
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
              <ThemeBlock doc={doc} p={p} />
              {rest.length > 0 ? (
                <div
                  style={{
                    flex: 1,
                    minHeight: 0,
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gridAutoRows: "minmax(0, 1fr)",
                    gap: 16,
                  }}
                >
                  {rest.map((entry) => (
                    <div
                      key={entry.work.id}
                      style={{ minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column" }}
                    >
                      <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
                        <Cover
                          work={entry.work}
                          p={p}
                          fit={entry.category === "music" ? "contain" : "cover"}
                          style={{ width: "100%", height: "100%", border: "none" }}
                        />
                      </div>
                      <div style={{ flex: "none", paddingTop: 6 }}>
                        <div
                          style={{
                            fontFamily: CN_SERIF,
                            fontSize: 12,
                            letterSpacing: "0.02em",
                            color: p.ink,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {entry.work.title || "未命名"}
                        </div>
                        <div
                          style={{
                            ...micro(p, { fontSize: 6, letterSpacing: "0.1em" }),
                            marginTop: 2,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {CATEGORY_META[entry.category].cn} · {entry.work.creator || "—"}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "flex-end",
                    paddingBottom: 20,
                  }}
                >
                  <div style={{ ...micro(p, { fontSize: 7, letterSpacing: "0.24em" }) }}>
                    AN EDITION OF ONE
                  </div>
                  <div
                    style={{
                      fontFamily: CN_SERIF,
                      fontSize: 20,
                      letterSpacing: "0.12em",
                      color: p.soft,
                      marginTop: 10,
                    }}
                  >
                    本期只收录了一件作品
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {footer}
      </div>
    </Frame>
  );
}
