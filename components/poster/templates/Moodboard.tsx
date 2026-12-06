import { useState } from "react";
import type { CSSProperties } from "react";
import { CATEGORY_META, flattenWorks } from "@/lib/types";
import type { JournalDesign, JournalDoc, Palette, PeriodInfo, Work } from "@/lib/types";
import { periodLabelCn, periodTitleEn } from "@/lib/period";
import { CN_SANS, CN_SERIF, Cover, Frame, SERIF, SegmentedText, micro } from "../shared";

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

/** 音乐专辑为 1:1 方图，竖版格子的留白处用同封面模糊放大作为背景填充。 */
function MusicCover({ work, p, style }: { work: Work; p: Palette; style?: CSSProperties }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(work.cover) && failedSrc !== work.cover;

  return (
    <div
      style={{
        position: "relative",
        overflow: "hidden",
        background: p.coverBackground,
        border: `1px solid ${p.divider}`,
        ...style,
      }}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={work.cover}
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
            // 放大避免模糊边缘露出透明空隙
            transform: "scale(1.18)",
            filter: "blur(20px)",
            opacity: 0.9,
          }}
        />
      ) : null}
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={work.cover}
          alt={work.title}
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(work.cover)}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "contain",
            display: "block",
          }}
        />
      ) : (
        <Cover work={work} p={p} style={{ width: "100%", height: "100%", border: "none" }} />
      )}
    </div>
  );
}

export function Moodboard({ doc, design, palette: p, period }: Props) {
  const all = flattenWorks(doc);
  // 配色跟随主题选择：直接取用当前调色板 token，切换配色即时生效
  const tone = {
    bg: p.background,
    deep: p.textPrimary,
    mid: p.textSecondary,
    accent: p.accent,
    soft: p.divider,
    card: p.surface,
  };
  const favorite = all.find((entry) => entry.work.title === doc.favorite) ?? null;

  // —— 主副标题交换：大字为中文整句标题，右侧小字为英文月份 ——
  const monthName = periodTitleEn(period);
  const cnTitle = `${periodLabelCn(period)}书影音记录`;
  // 按字符宽度估算：半角字符 0.56em，全角字符 1em
  const cnEm = [...cnTitle].reduce(
    (acc, ch) => acc + (/[\x00-\xff]/.test(ch) ? 0.56 : 1),
    0,
  );
  const titleSize = Math.max(36, Math.min(84, Math.floor(830 / Math.max(6, cnEm))));
  const ordered = favorite
    ? [favorite, ...all.filter((entry) => entry !== favorite)]
    : all;

  const columnCount = all.length <= 4 ? 2 : all.length <= 9 ? 3 : 4;
  const columns: CollageItem[][] = Array.from({ length: columnCount }, () => []);
  ordered.forEach((entry, index) => columns[index % columnCount].push({ entry, index }));
  const offsets = [0, 30, 12, 40];

  const compact = all.length > 12;

  return (
    <Frame p={p} style={{ background: tone.bg, color: tone.deep }}>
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
        {/* Masthead —— 与经典杂志一致的刊头（取色沿用拼贴板主题色） */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 6, height: 6, background: tone.accent, display: "inline-block" }} />
            <span style={micro(p, { color: tone.deep, fontSize: 9, letterSpacing: "0.3em" })}>
              MONTHLY JOURNAL
            </span>
          </div>
          <span style={micro(p, { fontSize: 8.5, letterSpacing: "0.26em" })}>
            BOOKS · FILMS · MUSIC
          </span>
          <span style={micro(p, { color: tone.deep, fontSize: 9, letterSpacing: "0.26em" })}>
            VOL. {period.volLabel} — {period.yearLabel}
          </span>
        </div>
        <div style={{ height: 1, background: tone.soft, marginTop: 13 }} />

        {/* 月份标题 —— 大字中文整句标题 + 英文月份小字副标题 */}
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
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontFamily: CN_SERIF,
                fontSize: titleSize,
                lineHeight: 1.12,
                letterSpacing: "0.06em",
                color: tone.deep,
                fontWeight: 500,
                whiteSpace: "pre-wrap",
              }}
            >
              <SegmentedText text={periodLabelCn(period)} suffix="书影音记录" />
            </div>
          </div>
          <div style={{ textAlign: "right", paddingBottom: 8, marginLeft: "auto" }}>
            <div
              style={{
                fontFamily: SERIF,
                fontSize: 21,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: tone.deep,
                lineHeight: 1.3,
              }}
            >
              {monthName}
            </div>
            {doc.theme ? (
              <div
                style={{
                  fontFamily: CN_SERIF,
                  fontSize: 15,
                  letterSpacing: "0.12em",
                  color: tone.mid,
                  marginTop: 9,
                  lineHeight: 1.5,
                }}
              >
                「{doc.theme}」
              </div>
            ) : null}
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
                    {entry.category === "music" ? (
                      <MusicCover work={entry.work} p={p} style={{ width: "100%", height: "100%" }} />
                    ) : (
                      <Cover
                        work={entry.work}
                        p={p}
                        style={{
                          width: "100%",
                          height: "100%",
                          border: `1px solid ${tone.soft}`,
                        }}
                      />
                    )}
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
                          {entry.category === "music" ? (
                            <MusicCover
                              work={entry.work}
                              p={p}
                              style={{ width: "100%", height: "100%" }}
                            />
                          ) : (
                            <Cover
                              work={entry.work}
                              p={p}
                              style={{
                                width: "100%",
                                height: "100%",
                                border: `1px solid ${tone.soft}`,
                              }}
                            />
                          )}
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

        {/* Footer —— 与经典杂志一致的分类统计 + 本期最爱 */}
        <div
          style={{
            flex: "none",
            marginTop: 14,
            borderTop: `1px solid ${tone.soft}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-end", padding: "15px 0 13px" }}>
            {(
              [
                ["books", doc.books.length],
                ["films", doc.films.length],
                ["music", doc.music.length],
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
                    borderLeft: i === 0 ? "none" : `1px solid ${tone.soft}`,
                    paddingLeft: i === 0 ? 0 : 22,
                    marginLeft: i === 0 ? 0 : 22,
                  }}
                >
                  <span
                    style={{
                      fontFamily: SERIF,
                      fontSize: 40,
                      lineHeight: 1,
                      color: tone.deep,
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
                        color: tone.deep,
                        letterSpacing: "0.18em",
                      }}
                    >
                      {CATEGORY_META[key].cn}
                    </span>
                    <span style={micro(p, { fontSize: 7, letterSpacing: "0.18em", color: tone.mid })}>
                      {CATEGORY_META[key].en}
                    </span>
                  </span>
                </div>
              ))}
            <div style={{ flex: 1 }} />
            {favorite ? (
              <div style={{ textAlign: "right", paddingBottom: 2 }}>
                <div style={micro(p, { fontSize: 7.5, letterSpacing: "0.2em", color: tone.mid })}>
                  本期最爱 · FAVORITE
                </div>
                <div
                  style={{
                    fontFamily: CN_SERIF,
                    fontSize: 14,
                    color: tone.deep,
                    marginTop: 5,
                    letterSpacing: "0.08em",
                  }}
                >
                  {favorite.work.title}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </Frame>
  );
}
