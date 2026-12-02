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
  SegmentedText,
  micro,
} from "../shared";

interface Props {
  doc: JournalDoc;
  design: JournalDesign;
  palette: Palette;
  period: PeriodInfo;
}

type Entry = ReturnType<typeof flattenWorks>[number];

const HEIGHT_STEPS = [1, 0.9, 0.97, 0.86, 0.93, 0.88, 1, 0.92];

function ShelfBoard({ p }: { p: Palette }) {
  return (
    <div style={{ flex: "none", marginTop: 10 }}>
      <div style={{ height: 6, background: p.ink, opacity: 0.82 }} />
      <div style={{ height: 3, background: p.accent, opacity: 0.55 }} />
    </div>
  );
}

function ShelfItem({
  entry,
  p,
  height,
  maxWidth,
  featured,
}: {
  entry: Entry;
  p: Palette;
  height: number;
  maxWidth: number;
  featured: boolean;
}) {
  const square = entry.category === "music";
  const coverW = Math.min(maxWidth, square ? height : height * 0.72);
  const coverH = height;
  return (
    <div
      style={{
        flex: "1 1 0",
        minWidth: 0,
        maxWidth: maxWidth + 8,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-end",
      }}
    >
      <Cover
        work={entry.work}
        p={p}
        fit={square ? "contain" : "cover"}
        style={{
          width: coverW,
          height: coverH,
          flex: "none",
          boxShadow: `0 10px 16px -14px ${p.ink}`,
        }}
      />
      <div style={{ width: coverW, marginTop: 7, flex: "none" }}>
        <div
          style={{
            fontFamily: CN_SERIF,
            fontSize: featured ? 12.5 : 10.5,
            letterSpacing: "0.02em",
            color: p.ink,
            lineHeight: 1.35,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {entry.work.title || "无题"}
        </div>
        <div
          style={{
            ...micro(p, { fontSize: 6.5, letterSpacing: "0.1em" }),
            marginTop: 2,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {entry.work.creator || "—"}
          {featured ? " · FAV." : ""}
        </div>
      </div>
    </div>
  );
}

export function PrivateLibrary({ doc, design, palette: p, period }: Props) {
  const all = flattenWorks(doc);
  const counts = {
    books: doc.books.length,
    films: doc.films.length,
    music: doc.music.length,
  };

  const sections = (["books", "films", "music"] as const)
    .map((category, ci) => ({
      category,
      ci,
      shelf: String.fromCharCode(65 + ci),
      items: all.filter((entry) => entry.category === category),
    }))
    .filter((section) => section.items.length > 0);

  const shelfHeight = sections.length ? 1210 / sections.length : 0;
  const spineless = design.layout === "b";
  const featured = spineless ? all.slice(0, Math.min(3, all.length)) : [];
  const spines = spineless ? all.slice(featured.length) : [];

  return (
    <Frame p={p}>
      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          padding: "62px 74px 46px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 6, height: 6, background: p.accent, display: "inline-block" }} />
            <span style={micro(p, { color: p.ink, fontSize: 9, letterSpacing: "0.34em" })}>
              PRIVATE LIBRARY
            </span>
          </div>
          <span style={micro(p, { fontSize: 7.5, letterSpacing: "0.24em" })}>
            SHELF CATALOGUE · {period.rangeText}
          </span>
        </div>
        <Rule p={p} style={{ marginTop: 14 }} />

        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 26,
            marginTop: 20,
            flex: "none",
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontFamily: CN_SERIF,
                fontSize: 40,
                letterSpacing: "0.16em",
                lineHeight: 1.3,
                color: p.ink,
              }}
            >
              <SegmentedText text={periodTitleCn(period)} suffix="私人收藏馆" />
            </div>
            <div
              style={{
                fontFamily: SERIF,
                fontSize: 18,
                letterSpacing: "0.24em",
                color: p.accent,
                marginTop: 8,
              }}
            >
              {periodTitleEn(period)} · A PRIVATE SHELF
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 24, flex: "none" }}>
            {(
              [
                ["books", counts.books],
                ["films", counts.films],
                ["music", counts.music],
              ] as const
            ).map(([key, value]) => (
              <div key={key} style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                <span style={{ fontFamily: SERIF, fontSize: 26, lineHeight: 1, color: p.ink }}>
                  {String(value).padStart(2, "0")}
                </span>
                <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.12em" })}>
                  {CATEGORY_META[key].cn}
                </span>
              </div>
            ))}
          </div>
        </div>

        <Rule p={p} style={{ marginTop: 16 }} />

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
            <div style={{ fontFamily: SERIF, fontSize: 64, lineHeight: 1, color: p.line }}>00</div>
            <div style={{ fontFamily: CN_SERIF, fontSize: 17, letterSpacing: "0.26em", color: p.ink }}>
              书架还没有藏书
            </div>
            <div style={micro(p, { fontSize: 7, letterSpacing: "0.24em" })}>
              THE SHELVES ARE EMPTY — ADD YOUR FIRST VOLUME
            </div>
          </div>
        ) : spineless ? (
          /* Spine index */
          <div style={{ flex: 1, minHeight: 0, marginTop: 22, display: "flex", flexDirection: "column" }}>
            <div style={{ flex: "0 0 auto", display: "flex", alignItems: "flex-start", gap: 26 }}>
              {featured.map((entry) => (
                <div
                  key={entry.work.id}
                  style={{ flex: "1 1 0", minWidth: 0, display: "flex", flexDirection: "column" }}
                >
                  <Cover
                    work={entry.work}
                    p={p}
                    fit={entry.category === "music" ? "contain" : "cover"}
                    style={{ width: "100%", maxWidth: 300, height: 360, flex: "none" }}
                  />
                  <div style={{ paddingTop: 10, minWidth: 0 }}>
                    <div style={micro(p, { fontSize: 7, letterSpacing: "0.18em" })}>
                      {CATEGORY_META[entry.category].en}
                    </div>
                    <div
                      style={{
                        fontFamily: CN_SERIF,
                        fontSize: 20,
                        letterSpacing: "0.02em",
                        lineHeight: 1.4,
                        color: p.ink,
                        marginTop: 7,
                      }}
                    >
                      {entry.work.title || "未命名"}
                    </div>
                    <div style={{ ...micro(p, { fontSize: 7.5 }), marginTop: 5 }}>
                      {entry.work.creator || "—"}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {spines.length > 0 ? (
              <div style={{ flex: 1, minHeight: 0, marginTop: 30, display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                  <span style={micro(p, { color: p.ink, fontSize: 8, letterSpacing: "0.24em" })}>
                    SPINE INDEX
                  </span>
                  <span style={micro(p, { fontSize: 6.5, letterSpacing: "0.16em" })}>
                    {String(spines.length).padStart(2, "0")} VOLUMES
                  </span>
                </div>
                <div
                  style={{
                    height: 560,
                    flex: "none",
                    display: "flex",
                    alignItems: "flex-end",
                    gap: 8,
                    paddingTop: 12,
                  }}
                >
                  {spines.map((entry, i) => {
                    const maxH = 500;
                    const h = Math.round(maxH * (0.62 + ((i * 37) % 34) / 100));
                    const width = Math.max(44, Math.min(110, Math.floor(1000 / spines.length) - 8));
                    const tint = i % 3 === 0 ? `${p.accent}30` : i % 3 === 1 ? p.surface : `${p.ink}18`;
                    return (
                      <div
                        key={entry.work.id}
                        style={{
                          width,
                          height: h,
                          flex: "none",
                          background: tint,
                          border: `1px solid ${p.line}`,
                          borderTop: `5px solid ${p.accent}`,
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "10px 0 8px",
                          boxSizing: "border-box",
                        }}
                      >
                        <span
                          style={{
                            fontFamily: SANS,
                            fontSize: 6,
                            letterSpacing: "0.06em",
                            color: p.soft,
                          }}
                        >
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span
                          style={{
                            writingMode: "vertical-rl",
                            fontFamily: CN_SERIF,
                            fontSize: 11,
                            letterSpacing: "0.12em",
                            color: p.ink,
                            maxHeight: h - 52,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {entry.work.title || "未命名"}
                        </span>
                        <span
                          style={{
                            fontFamily: SANS,
                            fontSize: 5.5,
                            letterSpacing: "0.04em",
                            color: p.soft,
                          }}
                        >
                          {CATEGORY_META[entry.category].en.slice(0, 3)}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <ShelfBoard p={p} />
                <div style={{ flex: 1 }} />
              </div>
            ) : null}
          </div>
        ) : (
          /* Shelves */
          <div
            style={{
              flex: 1,
              minHeight: 0,
              marginTop: 20,
              display: "flex",
              flexDirection: "column",
              gap: 22,
            }}
          >
            {sections.map(({ category, ci, shelf, items }) => {
              const gap = items.length > 6 ? 12 : 20;
              const availableW = 1010;
              const cellW = (availableW - (items.length - 1) * gap) / items.length;
              const baseH = Math.min(
                330,
                shelfHeight - 76,
                (cellW / (category === "music" ? 1 : 0.72)) * 1.02,
              );
              return (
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
                      flex: 1,
                      minHeight: 0,
                      display: "flex",
                      alignItems: "flex-end",
                      gap: gap,
                    }}
                  >
                    <div
                      style={{
                        width: 86,
                        flex: "none",
                        alignSelf: "flex-end",
                        paddingBottom: 4,
                        borderLeft: `2px solid ${p.accent}`,
                        paddingLeft: 12,
                        boxSizing: "border-box",
                      }}
                    >
                      <div style={micro(p, { fontSize: 7, letterSpacing: "0.2em" })}>
                        SHELF {shelf}
                      </div>
                      <div
                        style={{
                          fontFamily: CN_SERIF,
                          fontSize: 17,
                          letterSpacing: "0.14em",
                          color: p.ink,
                          marginTop: 4,
                        }}
                      >
                        {CATEGORY_META[category].cn}
                      </div>
                      <div style={micro(p, { fontSize: 6.5, letterSpacing: "0.12em" })}>
                        {String(items.length).padStart(2, "0")} VOL.
                      </div>
                    </div>
                    {items.map((entry, i) => (
                      <ShelfItem
                        key={entry.work.id}
                        entry={entry}
                        p={p}
                        height={Math.max(96, Math.round(baseH * HEIGHT_STEPS[(i + ci) % HEIGHT_STEPS.length]))}
                        maxWidth={Math.max(60, cellW)}
                        featured={entry.work.title === doc.favorite}
                      />
                    ))}
                    <div style={{ width: 12, flex: "none" }} />
                  </div>
                  <ShelfBoard p={p} />
                </div>
              );
            })}
          </div>
        )}

        <div
          style={{
            flex: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 20,
            paddingTop: 14,
          }}
        >
          <span style={micro(p, { fontSize: 7, letterSpacing: "0.22em" })}>
            {periodLabelCn(period)} · 入藏 {String(all.length).padStart(2, "0")} 件
          </span>
          <span
            style={{
              fontFamily: CN_SANS,
              fontSize: 10.5,
              letterSpacing: "0.12em",
              color: p.accent,
            }}
          >
            {doc.favorite ? `书架推荐 · ${doc.favorite}` : "A PERSONAL ARCHIVE OF BOOKS, FILMS & MUSIC"}
          </span>
        </div>
      </div>
    </Frame>
  );
}
