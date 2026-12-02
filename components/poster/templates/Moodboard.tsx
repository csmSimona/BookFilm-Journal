import type { CSSProperties } from "react";
import { CATEGORY_META, flattenWorks } from "@/lib/types";
import type { JournalDesign, JournalDoc, Palette, PeriodInfo } from "@/lib/types";
import { periodLabelCn, periodTitleCn, periodTitleEn } from "@/lib/period";
import { CN_SANS, CN_SERIF, Cover, Frame, SERIF } from "../shared";

interface Props {
  doc: JournalDoc;
  design: JournalDesign;
  palette: Palette;
  period: PeriodInfo;
}

type Entry = ReturnType<typeof flattenWorks>[number];

function hash(input: string) {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

function keywords(doc: JournalDoc, period: PeriodInfo) {
  const raw = (doc.theme || "")
    .split(/[，,。、·\/\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  const fallback = [
    periodTitleCn(period),
    doc.books.length ? "阅读" : "",
    doc.films.length ? "观影" : "",
    doc.music.length ? "聆听" : "",
  ].filter(Boolean);
  const list = [...raw, ...fallback].filter((item, index, arr) => arr.indexOf(item) === index);
  return list.slice(0, 4);
}

function cardCaption(entry: Entry, index: number, deep: string, mid: string, compact: boolean) {
  return (
    <div style={{ flex: "none", paddingTop: compact ? 3 : 5 }}>
      <div
        style={{
          fontFamily: CN_SERIF,
          fontSize: compact ? 8.5 : 10.5,
          letterSpacing: "0.03em",
          color: deep,
          lineHeight: 1.3,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {entry.work.title || "未命名"}
      </div>
      {!compact ? (
        <div
          style={{
            fontFamily: CN_SANS,
            fontSize: 6,
            letterSpacing: "0.08em",
            color: mid,
            marginTop: 2,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {String(index).padStart(2, "0")} · {CATEGORY_META[entry.category].cn} ·{" "}
          {entry.work.creator || "—"}
        </div>
      ) : null}
    </div>
  );
}

function Tape({ color, style }: { color: string; style?: CSSProperties }) {
  return (
    <span
      style={{
        position: "absolute",
        width: 54,
        height: 15,
        background: color,
        opacity: 0.55,
        ...style,
      }}
    />
  );
}

type CollageItem = { entry: Entry; index: number };

export function Moodboard({ doc, design, palette, period }: Props) {
  const all = flattenWorks(doc);
  const seed = doc.theme || period.monthsCn || "moodboard";
  const hue = hash(seed) % 360;
  const tone = {
    bg: `hsl(${hue}, 30%, 95%)`,
    deep: `hsl(${hue}, 20%, 18%)`,
    mid: `hsl(${hue}, 16%, 48%)`,
    accent: `hsl(${hue}, 38%, 40%)`,
    soft: `hsl(${hue}, 30%, 82%)`,
    card: `hsl(${hue}, 24%, 98%)`,
  };
  const words = keywords(doc, period);
  const favorite = all.find((entry) => entry.work.title === doc.favorite) ?? null;
  const ordered = favorite
    ? [favorite, ...all.filter((entry) => entry !== favorite)]
    : all;

  const columnCount = all.length <= 4 ? 2 : all.length <= 9 ? 3 : 4;
  const columns: CollageItem[][] = Array.from({ length: columnCount }, () => []);
  ordered.forEach((entry, index) => columns[index % columnCount].push({ entry, index }));
  const offsets = [0, 30, 12, 40];

  const compact = all.length > 12;

  return (
    <Frame p={palette} style={{ background: tone.bg, color: tone.deep }}>
      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          padding: "54px 62px 42px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Header */}
        <div
          style={{
            flex: "none",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 30,
          }}
        >
          <div>
            <div
              style={{
                fontFamily: SERIF,
                fontSize: 10,
                letterSpacing: "0.42em",
                color: tone.accent,
              }}
            >
              MOODBOARD · VOL. {period.volLabel}
            </div>
            <div
              style={{
                fontFamily: CN_SERIF,
                fontSize: 68,
                lineHeight: 1.15,
                letterSpacing: "0.14em",
                color: tone.deep,
                marginTop: 10,
                whiteSpace: "nowrap",
              }}
            >
              {periodTitleCn(period)}
            </div>
            <div
              style={{
                fontFamily: SERIF,
                fontSize: 17,
                fontStyle: "italic",
                letterSpacing: "0.18em",
                color: tone.mid,
                marginTop: 2,
              }}
            >
              {periodTitleEn(period)} · {String(all.length).padStart(2, "0")} MOMENTS
            </div>
          </div>

          <div style={{ width: 380, flex: "none", textAlign: "right" }}>
            <div
              style={{
                fontFamily: CN_SANS,
                fontSize: 7,
                letterSpacing: "0.24em",
                color: tone.mid,
              }}
            >
              月度关键词 · KEYWORDS
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "flex-end",
                gap: 6,
                marginTop: 9,
              }}
            >
              {words.map((word) => (
                <span
                  key={word}
                  style={{
                    fontFamily: CN_SERIF,
                    fontSize: 11,
                    letterSpacing: "0.1em",
                    color: tone.deep,
                    border: `1px solid ${tone.soft}`,
                    background: `${tone.card}`,
                    padding: "4px 9px",
                  }}
                >
                  {word}
                </span>
              ))}
            </div>
            {doc.summary ? (
              <div
                style={{
                  fontFamily: CN_SANS,
                  fontSize: 9.5,
                  lineHeight: 1.8,
                  letterSpacing: "0.04em",
                  color: tone.mid,
                  marginTop: 12,
                  display: "-webkit-box",
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {doc.summary}
              </div>
            ) : null}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                gap: 6,
                marginTop: 12,
              }}
            >
              <span
                style={{
                  width: 9,
                  height: 9,
                  background: tone.accent,
                  display: "inline-block",
                  borderRadius: 999,
                }}
              />
              <span
                style={{
                  fontFamily: CN_SANS,
                  fontSize: 6.5,
                  letterSpacing: "0.2em",
                  color: tone.mid,
                }}
              >
                TONE AUTO-GENERATED FROM THEME
              </span>
            </div>
          </div>
        </div>

        {all.length === 0 ? (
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
            <div style={{ fontFamily: SERIF, fontSize: 74, lineHeight: 1, color: tone.soft }}>00</div>
            <div
              style={{
                fontFamily: CN_SERIF,
                fontSize: 18,
                letterSpacing: "0.28em",
                color: tone.deep,
              }}
            >
              拼贴板还是空的
            </div>
            <div
              style={{
                fontFamily: CN_SANS,
                fontSize: 7,
                letterSpacing: "0.26em",
                color: tone.mid,
              }}
            >
              START COLLECTING YOUR MOMENTS
            </div>
          </div>
        ) : design.layout === "b" ? (
          /* Aligned collage */
          <div
            style={{
              flex: 1,
              minHeight: 0,
              marginTop: 22,
              display: "grid",
              gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
              gridAutoRows: "minmax(0, 1fr)",
              gap: 13,
            }}
          >
            {ordered.map((entry, i) => {
              const big = i === 0;
              const wide = i % 6 === 4;
              return (
                <div
                  key={entry.work.id}
                  style={{
                    minWidth: 0,
                    minHeight: 0,
                    gridColumn: `span ${big ? 2 : wide ? 2 : 1}`,
                    gridRow: `span ${big ? 2 : 1}`,
                    display: "flex",
                    flexDirection: "column",
                    background: tone.card,
                    padding: 6,
                    boxSizing: "border-box",
                    border: `1px solid ${tone.soft}`,
                  }}
                >
                  <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
                    <Cover
                      work={entry.work}
                      p={palette}
                      fit={entry.category === "music" ? "contain" : "cover"}
                      style={{
                        width: "100%",
                        height: "100%",
                        border: `1px solid ${tone.soft}`,
                      }}
                    />
                  </div>
                  {cardCaption(entry, i + 1, tone.deep, tone.mid, compact)}
                </div>
              );
            })}
          </div>
        ) : (
          /* Free collage */
          <div style={{ flex: 1, minHeight: 0, marginTop: 20, position: "relative" }}>
            <div
              style={{
                position: "absolute",
                left: 0,
                bottom: 18,
                fontFamily: SERIF,
                fontSize: 76,
                fontStyle: "italic",
                letterSpacing: "-0.02em",
                color: tone.accent,
                opacity: 0.14,
                lineHeight: 1,
                whiteSpace: "nowrap",
                zIndex: 0,
              }}
            >
              {periodTitleEn(period)}
            </div>

            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                gap: 18,
              }}
            >
              {columns.map((items, ci) => (
                <div
                  key={ci}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                    paddingTop: offsets[ci % offsets.length],
                  }}
                >
                  {items.map(({ entry, index }) => {
                    const rotate = index === 0 ? -1.3 : ((hash(entry.work.id) % 7) - 3) * 0.8;
                    const weight = index === 0 ? 2.3 : 1 + (hash(entry.work.id) % 5) * 0.1;
                    return (
                      <div
                        key={entry.work.id}
                        style={{
                          flex: `${weight} 1 0`,
                          minHeight: 0,
                          position: "relative",
                          display: "flex",
                          flexDirection: "column",
                          background: tone.card,
                          padding: 7,
                          boxSizing: "border-box",
                          border: `1px solid ${tone.soft}`,
                          transform: `rotate(${rotate}deg)`,
                          zIndex: index + 1,
                          boxShadow: `0 16px 26px -22px ${tone.deep}`,
                        }}
                      >
                        {index % 3 === 0 ? (
                          <Tape
                            color={tone.accent}
                            style={{
                              left: "50%",
                              top: -7,
                              marginLeft: -27,
                              transform: "rotate(-3deg)",
                            }}
                          />
                        ) : null}
                        <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
                          <Cover
                            work={entry.work}
                            p={palette}
                            fit={entry.category === "music" ? "contain" : "cover"}
                            style={{
                              width: "100%",
                              height: "100%",
                              border: `1px solid ${tone.soft}`,
                            }}
                          />
                        </div>
                        {cardCaption(entry, index + 1, tone.deep, tone.mid, compact)}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}

        <div
          style={{
            flex: "none",
            marginTop: 14,
            paddingTop: 10,
            borderTop: `1px solid ${tone.soft}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            fontFamily: CN_SANS,
            fontSize: 7,
            letterSpacing: "0.18em",
            color: tone.mid,
          }}
        >
          <span>{periodLabelCn(period)} · MOODBOARD</span>
          <span style={{ color: tone.accent }}>
            {favorite ? `中心情绪 · ${favorite.work.title}` : "A PERSONAL MOOD COLLAGE"}
          </span>
          <span>
            书 {String(doc.books.length).padStart(2, "0")} / 影 {String(doc.films.length).padStart(2, "0")}{" "}
            / 音 {String(doc.music.length).padStart(2, "0")}
          </span>
        </div>
      </div>
    </Frame>
  );
}
