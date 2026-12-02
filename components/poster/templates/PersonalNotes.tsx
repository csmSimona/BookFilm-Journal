import type { CSSProperties, ReactNode } from "react";
import { CATEGORY_META, flattenWorks } from "@/lib/types";
import type { JournalDesign, JournalDoc, Palette, PeriodInfo } from "@/lib/types";
import { periodLabelCn, periodTitleCn, periodTitleEn } from "@/lib/period";
import {
  CN_SANS,
  CN_SERIF,
  Cover,
  Frame,
  Rule,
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

function Tape({ color, style }: { color: string; style?: CSSProperties }) {
  return (
    <span
      style={{
        position: "absolute",
        width: 46,
        height: 13,
        background: color,
        opacity: 0.5,
        ...style,
      }}
    />
  );
}

function Sticky({
  p,
  children,
  rotate,
  style,
}: {
  p: Palette;
  children: ReactNode;
  rotate: number;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        position: "relative",
        background: p.surface,
        border: `1px solid ${p.line}`,
        boxShadow: `0 12px 22px -20px ${p.ink}`,
        transform: `rotate(${rotate}deg)`,
        padding: "14px 15px",
        boxSizing: "border-box",
        ...style,
      }}
    >
      <Tape
        color={`${p.accent}55`}
        style={{ left: "50%", top: -6, marginLeft: -23, transform: "rotate(-2deg)" }}
      />
      {children}
    </div>
  );
}

function EntryRow({
  entry,
  index,
  p,
  compact,
  favorite,
  fill,
}: {
  entry: Entry;
  index: number;
  p: Palette;
  compact?: boolean;
  favorite: boolean;
  fill?: boolean;
}) {
  const square = entry.category === "music";
  return (
    <div
      style={{
        breakInside: "avoid",
        display: "flex",
        alignItems: fill ? "center" : "flex-start",
        gap: compact ? 10 : 13,
        padding: compact ? "8px 0" : "11px 0",
        borderBottom: `1px solid ${p.line}`,
        flex: fill ? "1 1 0" : "none",
        minHeight: 0,
        overflow: fill ? "hidden" : "visible",
      }}
    >
      <div
        style={{
          width: compact ? 26 : 30,
          flex: "none",
          textAlign: "center",
          paddingTop: 2,
        }}
      >
        <div
          style={{
            fontFamily: SERIF,
            fontSize: compact ? 12 : 14,
            color: p.accent,
            lineHeight: 1,
          }}
        >
          {String(index).padStart(2, "0")}
        </div>
        <div style={{ width: 14, height: 1, background: p.accent, margin: "6px auto 0", opacity: 0.6 }} />
      </div>

      <div
        style={{
          flex: "none",
          background: "#FFFFFF",
          padding: 3,
          border: `1px solid ${p.line}`,
          transform: `rotate(${index % 2 === 0 ? -1.2 : 1.1}deg)`,
          boxShadow: `0 8px 14px -12px ${p.ink}`,
        }}
      >
        <Cover
          work={entry.work}
          p={p}
          fit={square ? "contain" : "cover"}
          style={{
            width: compact ? 38 : 52,
            height: compact ? 50 : 68,
            border: "none",
          }}
        />
      </div>

      <div style={{ flex: 1, minWidth: 0, paddingTop: 1 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <span
            style={{
              fontFamily: CN_SERIF,
              fontSize: compact ? 14 : 16,
              letterSpacing: "0.03em",
              color: p.ink,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {entry.work.title || "未命名"}
          </span>
          {favorite ? (
            <span
              style={{
                fontFamily: CN_SANS,
                fontSize: 7,
                letterSpacing: "0.1em",
                color: p.accent,
                flex: "none",
              }}
            >
              ★ 本期最爱
            </span>
          ) : null}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 8,
            marginTop: 3,
          }}
        >
          <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.12em" })}>
            {entry.work.creator || "—"}
            {entry.work.year ? ` · ${entry.work.year}` : ""}
          </span>
          <span
            style={{
              fontFamily: CN_SANS,
              fontSize: 6.5,
              letterSpacing: "0.08em",
              color: p.soft,
            }}
          >
            {CATEGORY_META[entry.category].cn}
          </span>
        </div>
        {entry.work.note && !compact ? (
          <div
            style={{
              fontFamily: CN_SANS,
              fontSize: 9.5,
              lineHeight: 1.7,
              letterSpacing: "0.03em",
              color: p.soft,
              marginTop: 4,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {entry.work.note}
          </div>
        ) : null}
      </div>

      <div
        style={{
          flex: "none",
          fontFamily: SERIF,
          fontSize: compact ? 12 : 14,
          color: p.ink,
          paddingTop: 2,
        }}
      >
        {formatRating(entry.work.rating)}
        <span style={{ fontSize: 7, color: p.soft }}>/5</span>
      </div>
    </div>
  );
}

function MonthTitle({ period, p }: { period: PeriodInfo; p: Palette }) {
  return (
    <div>
      <div style={micro(p, { fontSize: 7, letterSpacing: "0.3em" })}>MONTH OF</div>
      <div style={{ position: "relative", display: "inline-block", marginTop: 6 }}>
        <div
          style={{
            fontFamily: CN_SERIF,
            fontSize: 64,
            lineHeight: 1.18,
            letterSpacing: "0.14em",
            color: p.ink,
          }}
        >
          <SegmentedText text={periodTitleCn(period)} />
        </div>
        <div
          style={{
            position: "absolute",
            left: 2,
            right: 6,
            bottom: 4,
            height: 2,
            background: p.accent,
            opacity: 0.55,
            transform: "rotate(-1.2deg)",
          }}
        />
      </div>
      <div
        style={{
          fontFamily: SERIF,
          fontSize: 14,
          fontStyle: "italic",
          letterSpacing: "0.2em",
          color: p.soft,
          marginTop: 8,
        }}
      >
        {periodTitleEn(period)} · 写给自己的月度小结
      </div>
    </div>
  );
}

export function PersonalNotes({ doc, design, palette: p, period }: Props) {
  const all = flattenWorks(doc);
  const favorite = all.find((entry) => entry.work.title === doc.favorite) ?? all[0] ?? null;
  const ruled = design.layout === "b";
  const compact = all.length > 10;

  const counts = [
    ["阅读", doc.books.length],
    ["观影", doc.films.length],
    ["音乐", doc.music.length],
  ] as const;

  return (
    <Frame p={p}>
      {/* Paper texture */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          opacity: 0.5,
          backgroundImage: ruled
            ? `repeating-linear-gradient(to bottom, transparent 0 41px, ${p.line} 41px 42px)`
            : `repeating-linear-gradient(to bottom, transparent 0 27px, ${p.line} 27px 28px), repeating-linear-gradient(to right, transparent 0 27px, ${p.line} 27px 28px)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 94,
          top: 40,
          bottom: 40,
          width: 1,
          background: p.accent,
          opacity: 0.28,
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          padding: "52px 68px 38px 120px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={micro(p, { color: p.ink, fontSize: 8.5, letterSpacing: "0.32em" })}>
            PERSONAL NOTES
          </span>
          <span style={{ ...micro(p, { fontSize: 7, letterSpacing: "0.24em" }) }}>
            书 · 影 · 音 · PRIVATE JOURNAL
          </span>
          <span style={micro(p, { fontSize: 7, letterSpacing: "0.22em" })}>
            {period.rangeText}
          </span>
        </div>
        <Rule p={p} style={{ marginTop: 12 }} />

        <div
          style={{
            flex: "none",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 30,
            marginTop: 18,
          }}
        >
          <MonthTitle period={period} p={p} />
          <div style={{ display: "flex", alignItems: "flex-end", gap: 22, paddingBottom: 4 }}>
            {counts.map(([label, value]) => (
              <div key={label} style={{ textAlign: "right" }}>
                <div style={{ fontFamily: SERIF, fontSize: 28, lineHeight: 1, color: p.ink }}>
                  {String(value).padStart(2, "0")}
                </div>
                <div style={{ ...micro(p, { fontSize: 6.5, letterSpacing: "0.14em" }), marginTop: 3 }}>
                  {label}
                </div>
              </div>
            ))}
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
              gap: 18,
            }}
          >
            <div style={{ fontFamily: SERIF, fontSize: 62, lineHeight: 1, color: p.line }}>00</div>
            <div style={{ fontFamily: CN_SERIF, fontSize: 17, letterSpacing: "0.28em", color: p.ink }}>
              这一页还空着
            </div>
            <div style={micro(p, { fontSize: 7, letterSpacing: "0.24em" })}>
              A BLANK PAGE — START WRITING
            </div>
          </div>
        ) : ruled ? (
          /* Spread: list + pasted notes */
          <div style={{ flex: 1, minHeight: 0, marginTop: 18, display: "flex", gap: 36 }}>
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
              <div
                style={{
                  ...micro(p, { fontSize: 7, letterSpacing: "0.26em" }),
                  paddingBottom: 6,
                  borderBottom: `1px solid ${p.ink}`,
                }}
              >
                THIS MONTH I KEPT · 本月记录
              </div>
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                {all.map((entry, i) => (
                  <EntryRow
                    key={entry.work.id}
                    entry={entry}
                    index={i + 1}
                    p={p}
                    compact={compact || all.length > 14}
                    favorite={entry === favorite}
                    fill
                  />
                ))}
              </div>
            </div>

            <div style={{ width: 340, flex: "none", display: "flex", flexDirection: "column" }}>
              {favorite ? (
                <div
                  style={{
                    alignSelf: "center",
                    position: "relative",
                    background: "#FFFFFF",
                    padding: 7,
                    border: `1px solid ${p.line}`,
                    transform: "rotate(-1.6deg)",
                    boxShadow: `0 16px 26px -20px ${p.ink}`,
                  }}
                >
                  <Tape
                    color={`${p.accent}55`}
                    style={{ left: "50%", top: -7, marginLeft: -23, transform: "rotate(-3deg)" }}
                  />
                  <Cover
                    work={favorite.work}
                    p={p}
                    fit={favorite.category === "music" ? "contain" : "cover"}
                    style={{ width: 290, height: 380, border: "none" }}
                  />
                  <div
                    style={{
                      fontFamily: SERIF,
                      fontSize: 11,
                      fontStyle: "italic",
                      letterSpacing: "0.06em",
                      color: p.soft,
                      padding: "8px 4px 2px",
                    }}
                  >
                    {favorite.work.title || "未命名"} — favorite of the month
                  </div>
                </div>
              ) : null}

              {doc.theme ? (
                <Sticky p={p} rotate={1.4} style={{ marginTop: 26 }}>
                  <div style={micro(p, { fontSize: 6.5, letterSpacing: "0.24em" })}>THIS MONTH</div>
                  <div
                    style={{
                      fontFamily: CN_SERIF,
                      fontSize: 16,
                      letterSpacing: "0.1em",
                      lineHeight: 1.6,
                      color: p.ink,
                      marginTop: 7,
                    }}
                  >
                    「{doc.theme}」
                  </div>
                </Sticky>
              ) : null}

              {doc.summary ? (
                <div style={{ marginTop: 26 }}>
                  <div style={{ ...micro(p, { fontSize: 6.5, letterSpacing: "0.24em" }) }}>
                    A NOTE TO MYSELF
                  </div>
                  <div
                    style={{
                      fontFamily: CN_SANS,
                      fontSize: 10.5,
                      lineHeight: 1.9,
                      letterSpacing: "0.04em",
                      color: p.soft,
                      marginTop: 8,
                      display: "-webkit-box",
                      WebkitLineClamp: 7,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {doc.summary}
                  </div>
                  <div
                    style={{
                      fontFamily: SERIF,
                      fontSize: 12,
                      fontStyle: "italic",
                      color: p.accent,
                      marginTop: 10,
                      textAlign: "right",
                    }}
                  >
                    — {periodLabelCn(period)}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          /* Grid page: notes rail + entry list */
          <div style={{ flex: 1, minHeight: 0, marginTop: 20, display: "flex", gap: 40 }}>
            <div
              style={{
                width: 250,
                flex: "none",
                display: "flex",
                flexDirection: "column",
                gap: 22,
              }}
            >
              {doc.theme ? (
                <Sticky p={p} rotate={-1.6} style={{ marginTop: 6 }}>
                  <div style={micro(p, { fontSize: 6.5, letterSpacing: "0.24em" })}>THIS MONTH</div>
                  <div
                    style={{
                      fontFamily: CN_SERIF,
                      fontSize: 17,
                      letterSpacing: "0.12em",
                      lineHeight: 1.6,
                      color: p.ink,
                      marginTop: 8,
                    }}
                  >
                    「{doc.theme}」
                  </div>
                </Sticky>
              ) : null}

              {doc.summary ? (
                <Sticky p={p} rotate={1.1}>
                  <div style={micro(p, { fontSize: 6.5, letterSpacing: "0.24em" })}>
                    A NOTE TO MYSELF
                  </div>
                  <div
                    style={{
                      fontFamily: CN_SANS,
                      fontSize: 10,
                      lineHeight: 1.85,
                      letterSpacing: "0.03em",
                      color: p.soft,
                      marginTop: 8,
                      display: "-webkit-box",
                      WebkitLineClamp: 8,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {doc.summary}
                  </div>
                </Sticky>
              ) : null}

              <div style={{ flex: 1 }} />

              <div>
                <div style={{ ...micro(p, { fontSize: 6.5, letterSpacing: "0.24em" }) }}>
                  TOTAL · 本月合计
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    gap: 8,
                    marginTop: 5,
                  }}
                >
                  <span style={{ fontFamily: SERIF, fontSize: 42, lineHeight: 1, color: p.ink }}>
                    {String(all.length).padStart(2, "0")}
                  </span>
                  <span style={micro(p, { fontSize: 7, letterSpacing: "0.16em" })}>件作品</span>
                </div>
                <div style={{ ...micro(p, { fontSize: 6.5 }), marginTop: 8 }}>
                  {doc.favorite ? `FAV. ${doc.favorite}` : "NO FAVORITE YET"}
                </div>
              </div>
            </div>

            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
              <div
                style={{
                  ...micro(p, { fontSize: 7, letterSpacing: "0.26em" }),
                  paddingBottom: 6,
                  borderBottom: `1px solid ${p.ink}`,
                }}
              >
                RECORDS · 记录
              </div>
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  overflow: "hidden",
                  columnCount: all.length > 10 ? 2 : 1,
                  columnGap: 32,
                  paddingTop: 6,
                  display: all.length > 10 ? "block" : "flex",
                  flexDirection: "column",
                }}
              >
                {all.map((entry, i) => (
                  <EntryRow
                    key={entry.work.id}
                    entry={entry}
                    index={i + 1}
                    p={p}
                    compact={compact}
                    favorite={entry === favorite}
                    fill={all.length <= 10}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <div
          style={{
            flex: "none",
            marginTop: 14,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            paddingTop: 10,
            borderTop: `1px solid ${p.line}`,
          }}
        >
          <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.22em" })}>
            MONTHLY JOURNAL — PERSONAL NOTES
          </span>
          <span
            style={{
              fontFamily: SERIF,
              fontSize: 11,
              fontStyle: "italic",
              letterSpacing: "0.12em",
              color: p.accent,
            }}
          >
            written in {period.yearLabel}
          </span>
          <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.22em" })}>
            VOL. {period.volLabel} / PAGE 01
          </span>
        </div>
      </div>
    </Frame>
  );
}
