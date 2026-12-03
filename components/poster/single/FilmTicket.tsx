"use client";
import { useLayoutEffect, useRef, useState } from "react";
import {
  CN_SANS,
  DashedRule,
  PunchRow,
  ReviewText,
  SERIF,
  SingleFrame,
  SingleImage,
  SinglePosterProps,
  StarRating,
  TearNotch,
  buildTicketMaskImage,
  singlePosterHeight,
  ticketMaskStyle,
  ticketStageColor,
} from "./shared";

/* 模板 01 · CINEMA TICKET（电影票根版）
 * 排版与比例完全对齐书籍票根：同宽票身 + 满宽海报完整展示 + 粗黑体片名
 * + 影片档案网格 + 评分行 + 序号块；内容垂直居中，过高自动压缩海报。
 */

const TICKET_W = 780; // 票根宽度（与书籍票根一致）
const TICKET_MARGIN = 76; // 上下留白（与书籍票根一致）
const PAD_X = 70;
const POSTER_W = 630; // 海报完整展示，宽度随票身同比放大（与书籍封面同宽）

/**
 * 电影票根主体（票身）：衬纸画布模式与仅票根模式共用。
 * transparent = true 时不渲染衬纸色打孔圆片，改为在票身上用 mask 挖出真透明孔洞。
 */
export function FilmTicketBody({
  work,
  meta,
  palette: p,
  serial,
  transparent = false,
}: SinglePosterProps & { transparent?: boolean }) {
  // 观影日期未含年份时补上作品归档年份（如 07.04 → 2025.07.04）
  const dateText =
    meta.watchDate && serial?.year && !/^\d{4}/.test(meta.watchDate)
      ? `${serial.year}.${meta.watchDate}`
      : (meta.watchDate || "");

  const facts: [string, string | number | undefined][] = [
    ["导演:", work.creator],
    ["主演:", meta.cast],
    ["上映年份:", work.year],
    ["制片国家/地区:", meta.country],
    ["类型:", meta.genre],
    ["片长:", meta.runtime],
    ["观影日期:", dateText],
  ];
  const shownFacts = facts.filter(
    ([, value]) => value !== undefined && String(value).trim() !== "",
  );

  // 透明模式：测量票身高度与撕票线位置，动态生成打孔 mask
  const bodyRef = useRef<HTMLDivElement>(null);
  const tearRef = useRef<HTMLDivElement>(null);
  const [metrics, setMetrics] = useState({ height: 0, tearY: 0 });
  useLayoutEffect(() => {
    if (!transparent) return;
    const body = bodyRef.current;
    const tear = tearRef.current;
    if (!body || !tear) return;
    const update = () => {
      setMetrics({ height: body.offsetHeight, tearY: tear.offsetTop });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(body);
    return () => ro.disconnect();
  }, [transparent]);
  const maskStyle = transparent
    ? ticketMaskStyle(
        metrics.height > 0
          ? buildTicketMaskImage(TICKET_W, metrics.height, metrics.tearY)
          : undefined,
      )
    : {};

  const stage = transparent ? undefined : ticketStageColor(p);

  return (
    <div
      ref={bodyRef}
      style={{
        position: "relative",
        width: "100%",
        background: p.surface,
        borderRadius: 6,
        padding: `48px ${PAD_X}px 44px`,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        ...maskStyle,
      }}
    >
      {/* 上下邮票齿孔（半圆打穿票边）；透明模式不渲染色片，由 mask 挖出真透明孔 */}
      {!transparent && stage ? (
        <>
          <PunchRow p={p} count={15} hole={26} holeColor={stage} style={{ top: -13 }} />
          <PunchRow p={p} count={15} hole={26} holeColor={stage} style={{ bottom: -13 }} />
        </>
      ) : null}

      {/* 海报：完整展示不裁切，宽度按原始海报比例自适应，居中 */}
      <div
        style={{
          flex: "0 1 auto",
          minHeight: 200,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <SingleImage
          work={work}
          p={p}
          fit="contain"
          label="MOVIE POSTER"
          style={{ width: POSTER_W, border: "none" }}
        />
      </div>

      {/* 片名 + 上映年份（粗黑体，与书籍票根书名同规格） */}
      <div
        style={{
          fontFamily: CN_SANS,
          fontWeight: 700,
          fontSize: 58,
          lineHeight: 1.25,
          color: p.textPrimary,
          marginTop: 36,
          letterSpacing: "0.01em",
          wordBreak: "break-all",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
          flex: "none",
        }}
      >
        {work.title || "未命名"}
        {work.year ? (
          <span style={{ fontWeight: 500, fontSize: 38, marginLeft: 14 }}>({work.year})</span>
        ) : null}
      </div>

      {/* 撕票线：虚线 + 左右两侧打孔（位于片名下方分割线两侧） */}
      <div ref={tearRef} style={{ position: "relative", marginTop: 28, flex: "none" }}>
        {!transparent && stage ? (
          <>
            <TearNotch p={p} size={40} holeColor={stage} style={{ left: -(PAD_X + 20), top: -20 }} />
            <TearNotch p={p} size={40} holeColor={stage} style={{ right: -(PAD_X + 20), top: -20 }} />
          </>
        ) : null}
        <DashedRule p={p} />
      </div>

          {/* 英文原名（对应书籍票根的著者行位置与样式） */}
          {meta.titleEn ? (
            <div
              style={{
                fontFamily: CN_SANS,
                fontSize: 30,
                color: p.textSecondary,
                marginTop: 24,
                letterSpacing: "0.05em",
                lineHeight: 1.8,
                flex: "none",
              }}
            >
              {meta.titleEn}
            </div>
          ) : null}

          {/* 影片档案网格：粗体标签 + 值（与书籍票根出版档案同规格） */}
          {shownFacts.length > 0 && (
            <div
              style={{
                marginTop: 30,
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                columnGap: 32,
                rowGap: 26,
                flex: "none",
              }}
            >
              {shownFacts.map(([label, value]) => (
                <div key={label} style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontFamily: CN_SANS,
                      fontWeight: 700,
                      fontSize: 28,
                      color: p.textPrimary,
                      letterSpacing: "0.02em",
                    }}
                  >
                    {label}
                  </div>
                  <div
                    style={{
                      fontFamily: CN_SANS,
                      fontSize: 28,
                      lineHeight: 1.5,
                      color: p.textPrimary,
                      marginTop: 8,
                      letterSpacing: "0.01em",
                      wordBreak: "break-all",
                    }}
                  >
                    {String(value)}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 评分：五星 + 10 分制数字（数据存 0–5，展示 ×2） */}
          <div
            style={{
              marginTop: 32,
              display: "flex",
              alignItems: "center",
              gap: 14,
              flex: "none",
            }}
          >
            <span
              style={{
                fontFamily: CN_SANS,
                fontWeight: 700,
                fontSize: 30,
                color: p.textPrimary,
                flex: "none",
                letterSpacing: "0.02em",
              }}
            >
              评分:
            </span>
            <StarRating value={work.rating} p={p} count={5} size={40} gap={12} />
            <span
              style={{
                fontFamily: SERIF,
                fontSize: 32,
                color: p.textPrimary,
                flex: "none",
                marginLeft: 6,
              }}
            >
              {work.rating === undefined ? "—" : (work.rating * 2).toFixed(1)}
            </span>
          </div>

          {/* 影评：完整展示不截断；过长时由画布自动加高容纳 */}
          <ReviewText
            meta={meta}
            work={work}
            p={p}
            baseSize={30}
            style={{ marginTop: 26, flex: "none" }}
          />

          {/* 观影清单序号：分割线 + 年度序号 / 累计序号（无数据时整块不渲染） */}
          {serial ? (
            <div style={{ marginTop: 30, flex: "none" }}>
              <DashedRule p={p} />
              <div
                style={{
                  marginTop: 18,
                  display: "flex",
                  alignItems: "baseline",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <span
                  style={{
                    fontFamily: CN_SANS,
                    fontSize: 18,
                    letterSpacing: "0.12em",
                    color: p.muted,
                    flex: "none",
                  }}
                >
                  WATCH LIST · {serial.year}
                </span>
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    gap: 16,
                    flex: "none",
                  }}
                >
                  <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                    <span
                      style={{
                        fontFamily: CN_SANS,
                        fontSize: 18,
                        letterSpacing: "0.08em",
                        color: p.textSecondary,
                      }}
                    >
                      年度
                    </span>
                    <span
                      style={{
                        fontFamily: SERIF,
                        fontSize: 30,
                        letterSpacing: "0.04em",
                        color: p.textPrimary,
                      }}
                    >
                      {String(serial.index).padStart(2, "0")}
                    </span>
                  </span>
                  <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                    <span
                      style={{
                        fontFamily: CN_SANS,
                        fontSize: 18,
                        letterSpacing: "0.08em",
                        color: p.textSecondary,
                      }}
                    >
                      累计
                    </span>
                    <span
                      style={{
                        fontFamily: SERIF,
                        fontSize: 30,
                        letterSpacing: "0.04em",
                        color: p.textPrimary,
                      }}
                    >
                      {String(serial.allIndex).padStart(2, "0")}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          ) : null}
    </div>
  );
}

/** 电影票根完整海报：衬纸画布（stage 对比色）+ 垂直居中的票根主体。 */
export function FilmTicket(props: SinglePosterProps) {
  const posterH = singlePosterHeight("film_ticket", props.work, props.meta, props.serial);
  const stage = ticketStageColor(props.palette);
  return (
    <SingleFrame p={props.palette} height={posterH} noise={false} style={{ background: stage }}>
      {/* 定位容器：票根在其中垂直居中 */}
      <div
        style={{
          position: "absolute",
          left: (1242 - TICKET_W) / 2,
          width: TICKET_W,
          top: TICKET_MARGIN,
          bottom: TICKET_MARGIN,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        <FilmTicketBody {...props} />
      </div>
    </SingleFrame>
  );
}

export default FilmTicket;
