import { CATEGORY_META, flattenWorks } from "@/lib/types";
import type { JournalDesign, JournalDoc, Palette, PeriodInfo } from "@/lib/types";
import { withAlpha } from "@/lib/theme";
import { periodLabelCn, periodTitleCn, periodTitleEn } from "@/lib/period";
import { CN_SANS, CN_SERIF, Cover, Frame, SERIF, formatRating, micro } from "../shared";

interface Props {
  doc: JournalDoc;
  design: JournalDesign;
  palette: Palette;
  period: PeriodInfo;
}

type Entry = ReturnType<typeof flattenWorks>[number];

function Sprockets({ holes, p }: { holes: number; p: Palette }) {
  return (
    <div
      style={{
        width: 15,
        flex: "none",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "3px 0",
      }}
    >
      {Array.from({ length: holes }).map((_, i) => (
        <span
          key={i}
          style={{
            width: 9,
            height: 13,
            borderRadius: 2,
            background: withAlpha(p.textPrimary, 0.24),
            display: "block",
            marginLeft: 3,
          }}
        />
      ))}
    </div>
  );
}

function FrameCell({
  entry,
  index,
  p,
  holes,
}: {
  entry: Entry | null;
  index: number;
  p: Palette;
  holes: number;
}) {
  return (
    <div style={{ flex: "1 1 0", minHeight: 0, display: "flex", flexDirection: "column" }}>
      <div
        style={{
          position: "relative",
          flex: 1,
          minHeight: 0,
          background: entry ? p.surface : p.coverBackground,
          border: `1px solid ${p.divider}`,
          padding: 4,
          display: "flex",
          overflow: "hidden",
        }}
      >
        {entry ? (
          <>
            <Cover
              work={entry.work}
              p={p}
              fit={entry.category === "music" ? "contain" : "cover"}
              style={{ width: "100%", height: "100%", border: "none" }}
            />
            <span
              style={{
                position: "absolute",
                left: 8,
                top: 8,
                background: withAlpha(p.textPrimary, 0.72),
                color: p.background,
                fontFamily: CN_SANS,
                fontSize: 6.5,
                letterSpacing: "0.12em",
                padding: "3px 5px",
              }}
            >
              {String(index).padStart(2, "0")}A
            </span>
          </>
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span style={{ fontFamily: SERIF, fontSize: 11, color: p.divider }}>—</span>
          </div>
        )}
      </div>
      <div
        style={{
          flex: "none",
          paddingTop: 5,
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: 6,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontFamily: CN_SERIF,
              fontSize: 10.5,
              letterSpacing: "0.03em",
              color: entry ? p.textPrimary : p.divider,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {entry ? entry.work.title || "未命名" : " "}
          </div>
          <div
            style={{
              fontFamily: CN_SANS,
              fontSize: 6,
              letterSpacing: "0.08em",
              color: p.muted,
              marginTop: 2,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {entry
              ? `${entry.work.creator || "—"} · ${
                  CATEGORY_META[entry.category].en
                } · ${formatRating(entry.work.rating)}`
              : "UNEXPOSED"}
          </div>
        </div>
        <span
          style={{
            fontFamily: SERIF,
            fontSize: 6,
            letterSpacing: "0.08em",
            color: p.muted,
            flex: "none",
          }}
        >
          {String(index).padStart(2, "0")}/{String(holes).padStart(2, "0")}
        </span>
      </div>
    </div>
  );
}

export function FilmDiary({ doc, design, palette: p, period }: Props) {
  const all = flattenWorks(doc);

  const strips =
    design.layout === "b"
      ? Math.max(1, Math.min(4, all.length || 1))
      : all.length <= 3
        ? 1
        : all.length <= 8
          ? 2
          : all.length <= 12
            ? 3
            : 4;
  const perStrip = Math.max(1, Math.ceil(all.length / strips));
  const slots = strips * perStrip;
  const holes = Math.max(6, perStrip * 3);

  const big = period.big || "11";
  const bigSize = Math.max(56, Math.min(148, Math.floor(430 / Math.max(2, big.length * 0.6))));

  const counts = {
    books: doc.books.length,
    films: doc.films.length,
    music: doc.music.length,
  };

  return (
    <Frame p={p}>
      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          padding: "50px 58px 40px",
          display: "flex",
          flexDirection: "column",
          color: p.textPrimary,
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span
            style={{
              fontFamily: SERIF,
              fontSize: 11,
              letterSpacing: "0.42em",
              color: p.textPrimary,
            }}
          >
            FILM DIARY
          </span>
          <span style={{ ...micro(p, { fontSize: 6.5, letterSpacing: "0.3em" }), color: p.muted }}>
            KODAK 400TX · 35MM · CONTACT SHEET
          </span>
          <span style={{ ...micro(p, { fontSize: 6.5, letterSpacing: "0.24em" }), color: p.muted }}>
            ROLL {period.volLabel} / {period.yearLabel}
          </span>
        </div>
        <div style={{ height: 1, background: p.divider, marginTop: 12 }} />

        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 30,
            marginTop: 16,
            flex: "none",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-end", gap: 24 }}>
            <span
              style={{
                fontFamily: SERIF,
                fontSize: bigSize,
                lineHeight: 0.78,
                letterSpacing: "-0.04em",
                color: p.textPrimary,
                fontWeight: 500,
                whiteSpace: "nowrap",
              }}
            >
              {big}
            </span>
            <div style={{ paddingBottom: 6 }}>
              <div
                style={{
                  fontFamily: CN_SERIF,
                  fontSize: 24,
                  letterSpacing: "0.24em",
                  color: p.textPrimary,
                }}
              >
                {periodTitleCn(period)}胶片日记
              </div>
              <div
                style={{
                  fontFamily: SERIF,
                  fontSize: 13,
                  letterSpacing: "0.22em",
                  color: p.muted,
                  marginTop: 7,
                }}
              >
                {periodTitleEn(period)} · A MONTH IN FRAMES
              </div>
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div
              style={{
                fontFamily: SERIF,
                fontSize: 34,
                lineHeight: 1,
                color: p.accent,
              }}
            >
              {String(all.length).padStart(2, "0")}
            </div>
            <div style={{ ...micro(p, { fontSize: 6.5, letterSpacing: "0.2em" }), color: p.muted }}>
              FRAMES · {holes} EXPOSURES
            </div>
          </div>
        </div>

        {doc.theme ? (
          <div
            style={{
              flex: "none",
              marginTop: 12,
              paddingTop: 10,
              borderTop: `1px solid ${p.divider}`,
              display: "flex",
              alignItems: "baseline",
              gap: 12,
            }}
          >
            <span style={{ ...micro(p, { fontSize: 6.5, letterSpacing: "0.22em" }), color: p.muted }}>
              THEME
            </span>
            <span
              style={{
                fontFamily: CN_SERIF,
                fontSize: 15,
                letterSpacing: "0.14em",
                color: p.textPrimary,
              }}
            >
              「{doc.theme}」
            </span>
          </div>
        ) : null}

        {/* Film strips */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            marginTop: 16,
            display: "flex",
            gap: 14,
          }}
        >
          {Array.from({ length: strips }).map((_, stripIndex) => {
            const start = stripIndex * perStrip;
            const frames = Array.from({ length: perStrip }).map((__, i) => {
              const entry = all[start + i] ?? null;
              return { entry, index: start + i + 1 };
            });
            return (
              <div
                key={stripIndex}
                style={{
                  flex: "1 1 0",
                  minWidth: 0,
                  display: "flex",
                  gap: 10,
                  padding: "10px 8px",
                  background: p.surface,
                  border: `1px solid ${p.divider}`,
                }}
              >
                <Sprockets holes={holes} p={p} />
                <div
                  style={{
                    flex: 1,
                    minWidth: 0,
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  {frames.map(({ entry, index }) => (
                    <FrameCell
                      key={entry?.work.id ?? `empty-${stripIndex}-${index}`}
                      entry={entry}
                      index={index}
                      p={p}
                      holes={perStrip}
                    />
                  ))}
                </div>
                <Sprockets holes={holes} p={p} />
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div
          style={{
            flex: "none",
            marginTop: 14,
            paddingTop: 10,
            borderTop: `1px solid ${p.divider}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          <span style={{ ...micro(p, { fontSize: 6.5, letterSpacing: "0.22em" }), color: p.muted }}>
            {periodLabelCn(period)} · 书 {String(counts.books).padStart(2, "0")} / 影{" "}
            {String(counts.films).padStart(2, "0")} / 音 {String(counts.music).padStart(2, "0")}
          </span>
          <span
            style={{
              fontFamily: CN_SANS,
              fontSize: 8.5,
              letterSpacing: "0.14em",
              color: p.accent,
            }}
          >
            {doc.favorite ? `本期最爱 · ${doc.favorite}` : "A PERSONAL FILM DIARY"}
          </span>
          <span style={{ ...micro(p, { fontSize: 6.5, letterSpacing: "0.2em" }), color: p.muted }}>
            {slots} SLOTS · HAND-DEVELOPED
          </span>
        </div>
      </div>
    </Frame>
  );
}
