import { flattenWorks } from "@/lib/types";
import type { JournalDesign, JournalDoc, Palette, PeriodInfo } from "@/lib/types";
import { periodLabelCn, periodTitleCn } from "@/lib/period";
import { CN_SERIF, Cover, Frame, Rule, SANS, SERIF, SegmentedText, micro } from "../shared";

interface Props {
  doc: JournalDoc;
  design: JournalDesign;
  palette: Palette;
  period: PeriodInfo;
}

export function TheCollection({ doc, design, palette: p, period }: Props) {
  const all = flattenWorks(doc);

  const columnCount =
    all.length <= 4
      ? Math.max(all.length, 1)
      : all.length <= 9
        ? 3
        : all.length <= 16
          ? 4
          : all.length <= 30
            ? 5
            : all.length <= 48
              ? 6
              : 8;
  const columns: (typeof all)[] = Array.from({ length: columnCount }, () => []);
  all.forEach((entry, i) => {
    columns[i % columnCount].push(entry);
  });

  const offsets =
    design.layout === "a" ? [0, 52, 16, 74, 30, 44, 10, 60] : [0, 0, 0, 0, 0, 0, 0, 0];

  return (
    <Frame p={p}>
      <div
        style={{
          position: "absolute",
          inset: 22,
          border: `1px solid ${p.line}`,
          pointerEvents: "none",
          zIndex: 2,
        }}
      />
      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          padding: "58px 70px 46px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 6, height: 6, background: p.accent, display: "inline-block" }} />
            <span style={micro(p, { color: p.ink, fontSize: 9, letterSpacing: "0.32em" })}>
              THE COLLECTION
            </span>
          </div>
          <span style={micro(p, { fontSize: 8.5, letterSpacing: "0.3em" })}>
            {period.en} {period.yearLabel}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            marginTop: 18,
          }}
        >
          <div style={{ maxWidth: 660 }}>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                flexWrap: "wrap",
                gap: 14,
              }}
            >
              <span
                style={{
                  fontFamily: CN_SERIF,
                  fontSize: 30,
                  letterSpacing: "0.26em",
                  color: p.ink,
                  lineHeight: 1.35,
                }}
              >
                <SegmentedText text={periodTitleCn(period)} suffix="作品收藏集" />
              </span>
            </div>
            <div
              style={{
                ...micro(p, { fontSize: 8.5, letterSpacing: "0.24em" }),
                marginTop: 10,
              }}
            >
              <SegmentedText text={periodLabelCn(period)} suffix=" · A PERSONAL ARCHIVE" /> —{" "}
              {String(all.length).padStart(2, "0")} WORKS
            </div>
          </div>
          {doc.theme ? (
            <div style={{ textAlign: "right", paddingBottom: 2 }}>
              <div
                style={{
                  fontFamily: CN_SERIF,
                  fontSize: 15,
                  letterSpacing: "0.14em",
                  color: p.soft,
                  lineHeight: 1.5,
                  maxWidth: 420,
                }}
              >
                「{doc.theme}」
              </div>
            </div>
          ) : null}
        </div>

        {all.length === 0 ? (
          <div
            style={{
              flex: 1,
              minHeight: 0,
              marginTop: 22,
              border: `1px solid ${p.line}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 22,
            }}
          >
            <div style={{ fontFamily: SERIF, fontSize: 68, lineHeight: 1, color: p.line }}>
              00
            </div>
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  fontFamily: CN_SERIF,
                  fontSize: 17,
                  letterSpacing: "0.26em",
                  color: p.ink,
                }}
              >
                收藏集还是空的
              </div>
              <div
                style={{
                  ...micro(p, { fontSize: 7.5, letterSpacing: "0.24em" }),
                  marginTop: 10,
                }}
              >
                AN EMPTY ARCHIVE — ADD YOUR FIRST WORK
              </div>
            </div>
          </div>
        ) : (
          <div
            style={{
              flex: 1,
              minHeight: 0,
              marginTop: 22,
              display: "flex",
              gap: 16,
            }}
          >
            {columns.map((items, ci) => (
              <div
                key={ci}
                style={{
                  flex: 1,
                  minWidth: 0,
                  minHeight: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                  paddingTop: offsets[ci] ?? 0,
                }}
              >
                {items.map((entry) => {
                  const index = all.findIndex((x) => x.work.id === entry.work.id) + 1;
                  return (
                    <div
                      key={entry.work.id}
                      style={{
                        flex: 1,
                        minHeight: 0,
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: entry.category === "music" ? "center" : "flex-start",
                      }}
                    >
                      {entry.category === "music" ? (
                        <div
                          style={{
                            width: "100%",
                            aspectRatio: "1 / 1",
                            maxHeight: "calc(100% - 30px)",
                            flex: "none",
                          }}
                        >
                          <Cover
                            work={entry.work}
                            p={p}
                            fit="contain"
                            style={{ width: "100%", height: "100%" }}
                          />
                        </div>
                      ) : (
                        <Cover work={entry.work} p={p} style={{ flex: 1, minHeight: 0 }} />
                      )}
                      <div
                        style={{
                          marginTop: 7,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 8,
                          flex: "none",
                        }}
                      >
                        <span
                          style={{
                            fontFamily: SANS,
                            fontSize: 8.5,
                            letterSpacing: "0.18em",
                            color: p.accent,
                          }}
                        >
                          {String(index).padStart(2, "0")}
                        </span>
                        <span
                          style={{
                            fontFamily: CN_SERIF,
                            fontSize: 13,
                            letterSpacing: "0.08em",
                            color: p.soft,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {entry.work.title || "未命名"}
                        </span>
                      </div>
                    </div>
                  );
                })}
                {items.length === 0 ? (
                  <div style={{ flex: 1, border: `1px solid ${p.line}` }} />
                ) : null}
              </div>
            ))}
          </div>
        )}

        <div style={{ marginTop: 18, flex: "none" }}>
          <Rule p={p} />
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "flex-end",
              gap: 36,
              paddingTop: 16,
            }}
          >
            <div style={{ textAlign: "right", flex: "none" }}>
              {doc.favorite ? (
                <>
                  <div style={micro(p, { fontSize: 7.5, letterSpacing: "0.2em" })}>
                    FAVORITE — 本期最爱
                  </div>
                  <div
                    style={{
                      fontFamily: CN_SERIF,
                      fontSize: 13,
                      letterSpacing: "0.1em",
                      color: p.ink,
                      marginTop: 6,
                    }}
                  >
                    {doc.favorite}
                  </div>
                </>
              ) : null}
              <div
                style={{
                  fontFamily: SERIF,
                  fontSize: 9,
                  letterSpacing: "0.18em",
                  color: p.soft,
                  marginTop: 8,
                }}
              >
                VOL. {period.volLabel} / {period.yearLabel}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Frame>
  );
}
