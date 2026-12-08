import { CATEGORY_META, flattenWorks, isFavoriteSpecial } from "@/lib/types";
import type { JournalDesign, JournalDoc, Palette, PeriodInfo } from "@/lib/types";
import { periodLabelCn, periodTitleCn } from "@/lib/period";
import {
  CN_SANS,
  CN_SERIF,
  Cover,
  Frame,
  Rule,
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

function Article({
  entry,
  index,
  p,
  period,
  lead = false,
  compact = false,
}: {
  entry: Entry;
  index: number;
  p: Palette;
  period: PeriodInfo;
  lead?: boolean;
  compact?: boolean;
}) {
  const meta = CATEGORY_META[entry.category];
  const coverW = lead ? 150 : compact ? 46 : 62;
  const coverH = lead ? 200 : compact ? 62 : 86;
  return (
    <div
      style={{
        flex: "1 1 0",
        minHeight: 0,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        paddingTop: compact ? 7 : 10,
        paddingBottom: compact ? 7 : 10,
        borderTop: `1px solid ${lead ? p.ink : p.line}`,
      }}
    >
      <div
        style={{
          ...micro(p, { fontSize: compact ? 6 : 6.5, letterSpacing: "0.18em" }),
          color: p.accent,
          flex: "none",
        }}
      >
        {meta.en} · {meta.cn} — {String(index).padStart(2, "0")}
      </div>
      <div
        style={{
          fontFamily: CN_SERIF,
          fontSize: lead ? 28 : compact ? 14 : 17,
          lineHeight: 1.35,
          letterSpacing: "0.02em",
          color: p.ink,
          marginTop: compact ? 4 : 6,
          flex: "none",
          display: "-webkit-box",
          WebkitLineClamp: lead ? 2 : 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {entry.work.title || "未命名"}
      </div>
      <div
        style={{
          ...micro(p, { fontSize: compact ? 6 : 7, letterSpacing: "0.1em" }),
          marginTop: 4,
          flex: "none",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {entry.work.creator || "—"}
        {entry.work.year ? ` · ${entry.work.year}` : ""}
      </div>
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          gap: compact ? 8 : 10,
          marginTop: compact ? 5 : 8,
        }}
      >
        <Cover
          work={entry.work}
          p={p}
          fit={entry.category === "music" ? "contain" : "cover"}
          style={{ width: coverW, height: coverH, flex: "none" }}
        />
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
          {entry.work.note && !compact ? (
            <div
              style={{
                fontFamily: CN_SANS,
                fontSize: lead ? 11 : 9.5,
                lineHeight: 1.7,
                letterSpacing: "0.02em",
                color: p.soft,
                display: "-webkit-box",
                WebkitLineClamp: lead ? 8 : 5,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {entry.work.note}
            </div>
          ) : null}
          {!entry.work.note && !compact ? (
            <div
              style={{
                fontFamily: CN_SANS,
                fontSize: 9.5,
                lineHeight: 1.7,
                color: p.soft,
                display: "-webkit-box",
                WebkitLineClamp: 4,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {meta.cn}记录于{periodLabelCn(period)}
              {entry.work.creator ? `，来自${entry.work.creator}。` : "。"}
            </div>
          ) : null}
          <div style={{ flex: 1 }} />
          <div
            style={{
              flex: "none",
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              borderTop: `1px dotted ${p.line}`,
              paddingTop: 4,
              marginTop: 4,
            }}
          >
            <span style={micro(p, { fontSize: 6, letterSpacing: "0.14em" })}>{meta.en}</span>
            <span style={{ fontFamily: SERIF, fontSize: lead ? 15 : 11, color: p.ink }}>
              {formatRating(entry.work.rating)}
              <span style={{ fontSize: 7, color: p.soft }}> / 10</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Masthead({ p, period, theme }: { p: Palette; period: PeriodInfo; theme: string }) {
  return (
    <div style={{ flex: "none" }}>
      <Rule p={p} style={{ height: 2, background: p.ink }} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "7px 0",
        }}
      >
        <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.2em" })}>
          VOL. {period.volLabel} · {period.yearLabel}
        </span>
        <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.4em" })}>
          书 · 影 · 音 文 化 报
        </span>
        <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.2em" })}>
          {period.rangeText} · PRICE ¥0.00
        </span>
      </div>
      <Rule p={p} />
      <div style={{ textAlign: "center", padding: "14px 0 10px" }}>
        <div
          style={{
            fontFamily: CN_SERIF,
            fontSize: 13,
            letterSpacing: "0.55em",
            color: p.soft,
          }}
        >
          文 化 公 报
        </div>
        <div
          style={{
            fontFamily: SERIF,
            fontSize: 72,
            lineHeight: 1.05,
            letterSpacing: "0.02em",
            color: p.ink,
            fontWeight: 600,
            marginTop: 2,
          }}
        >
          THE CULTURE GAZETTE
        </div>
      </div>
      <div style={{ height: 3, background: p.ink }} />
      <Rule p={p} style={{ marginTop: 3 }} />
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 24,
          padding: "12px 0 14px",
        }}
      >
        <span
          style={{
            fontFamily: CN_SERIF,
            fontSize: 30,
            letterSpacing: "0.08em",
            lineHeight: 1.3,
            color: p.ink,
            maxWidth: 760,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {theme}
        </span>
        <div style={{ textAlign: "right", flex: "none" }}>
          <div style={micro(p, { fontSize: 6.5, letterSpacing: "0.2em" })}>
            {periodTitleCn(period)} · 特刊
          </div>
          <div
            style={{
              fontFamily: SERIF,
              fontSize: 12,
              letterSpacing: "0.18em",
              color: p.accent,
              marginTop: 5,
            }}
          >
            A PERSONAL DAILY
          </div>
        </div>
      </div>
      <div style={{ height: 1, background: p.ink, opacity: 0.6 }} />
    </div>
  );
}

export function CultureGazette({ doc, design, palette: p, period }: Props) {
  const all = flattenWorks(doc);
  const favorite = all.find((entry) => entry.work.title === doc.favorite) ?? all[0] ?? null;
  const theme =
    doc.theme || (all.length ? `${periodTitleCn(period)}文化观察` : "等待第一期付印");

  const counts = {
    books: doc.books.length,
    films: doc.films.length,
    music: doc.music.length,
  };

  const columnsFor = (count: number) => {
    const cols = count <= 4 ? 2 : count <= 12 ? 3 : 4;
    return Array.from({ length: cols }, () => [] as Entry[]);
  };

  const distribute = (entries: Entry[]) => {
    const columns = columnsFor(entries.length);
    entries.forEach((entry, i) => columns[i % columns.length].push(entry));
    return columns;
  };

  const leadMode = design.layout === "b";
  const bodyEntries = leadMode ? all.filter((entry) => entry !== favorite) : all;
  const columns = distribute(bodyEntries);
  const compact = bodyEntries.length > 9;

  const footer = (
    <div style={{ flex: "none", marginTop: 12 }}>
      <Rule p={p} style={{ height: 1, background: p.ink, opacity: 0.6 }} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingTop: 7,
        }}
      >
        <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.22em" })}>
          THE CULTURE GAZETTE · {periodLabelCn(period)}
        </span>
        <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.2em" })}>
          书 {String(counts.books).padStart(2, "0")} / 影 {String(counts.films).padStart(2, "0")} /
          音 {String(counts.music).padStart(2, "0")} · 共 {all.length} 件
        </span>
        <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.22em" })}>PAGE 01</span>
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
          padding: "46px 62px 38px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Masthead p={p} period={period} theme={theme} />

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
            <div style={{ fontFamily: SERIF, fontSize: 80, lineHeight: 1, color: p.line }}>00</div>
            <div style={{ fontFamily: CN_SERIF, fontSize: 20, letterSpacing: "0.3em", color: p.ink }}>
              本期暂无新闻
            </div>
            <div style={micro(p, { fontSize: 7, letterSpacing: "0.28em" })}>
              NO STORIES FILED — THE PRESS IS WAITING
            </div>
          </div>
        ) : leadMode ? (
          <div style={{ flex: 1, minHeight: 0, marginTop: 16, display: "flex", flexDirection: "column" }}>
            {/* Lead story */}
            <div style={{ flex: "0 0 auto", display: "flex", gap: 22, paddingBottom: 14 }}>
              <Cover
                work={favorite.work}
                p={p}
                fit={favorite.category === "music" ? "contain" : "cover"}
                style={{ width: 220, height: 290, flex: "none" }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    ...micro(p, { fontSize: 6.5, letterSpacing: "0.2em" }),
                    color: p.accent,
                  }}
                >
                  LEAD STORY · 头条 · {CATEGORY_META[favorite.category].cn}
                </div>
                <div
                  style={{
                    fontFamily: CN_SERIF,
                    fontSize: 38,
                    lineHeight: 1.3,
                    letterSpacing: "0.02em",
                    color: p.ink,
                    marginTop: 8,
                  }}
                >
                  {favorite.work.title || "未命名"}
                </div>
                <div style={{ ...micro(p, { fontSize: 7, letterSpacing: "0.14em" }), marginTop: 7 }}>
                  {favorite.work.creator || "—"}
                  {favorite.work.year ? ` · ${favorite.work.year}` : ""} · 本期最爱
                </div>
                <div
                  style={{
                    fontFamily: CN_SANS,
                    fontSize: 12,
                    lineHeight: 1.8,
                    letterSpacing: "0.03em",
                    color: p.soft,
                    marginTop: 12,
                    display: "-webkit-box",
                    WebkitLineClamp: 4,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                >
                  {favorite.work.note || doc.summary || "本期最值得留下的一件作品。"}
                </div>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "baseline",
                    gap: 6,
                    marginTop: 12,
                    borderTop: `1px solid ${p.ink}`,
                    paddingTop: 6,
                  }}
                >
                  <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.16em" })}>RATING</span>
                  <span style={{ fontFamily: SERIF, fontSize: 18, color: p.ink }}>
                    {formatRating(favorite.work.rating)}
                  </span>
                  <span style={{ fontFamily: SERIF, fontSize: 9, color: p.soft }}>/ 10</span>
                </div>
              </div>
            </div>

            <div style={{ flex: 1, minHeight: 0, display: "flex", gap: 24 }}>
              {columns.map((items, ci) => (
                <div
                  key={ci}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    minHeight: 0,
                    display: "flex",
                    flexDirection: "column",
                    paddingLeft: ci === 0 ? 0 : 18,
                    borderLeft: ci === 0 ? "none" : `1px solid ${p.line}`,
                  }}
                >
                  {items.map((entry) => (
                    <Article
                      key={entry.work.id}
                      entry={entry}
                      index={all.indexOf(entry) + 1}
                      p={p}
                      period={period}
                      compact={compact}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, minHeight: 0, marginTop: 14, display: "flex", gap: 24 }}>
            {columns.map((items, ci) => (
              <div
                key={ci}
                style={{
                  flex: 1,
                  minWidth: 0,
                  minHeight: 0,
                  display: "flex",
                  flexDirection: "column",
                  paddingLeft: ci === 0 ? 0 : 18,
                  borderLeft: ci === 0 ? "none" : `1px solid ${p.line}`,
                }}
              >
                {items.map((entry) => (
                  <Article
                    key={entry.work.id}
                    entry={entry}
                    index={all.indexOf(entry) + 1}
                    p={p}
                    period={period}
                    compact={compact}
                    lead={entry === favorite}
                  />
                ))}
              </div>
            ))}
          </div>
        )}

        {footer}
      </div>
    </Frame>
  );
}
