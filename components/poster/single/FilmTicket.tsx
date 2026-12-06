"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  BlurredCoverBackdrop,
  CN_SANS,
  DashedRule,
  formatSerial,
  manualSerial,
  PunchColumn,
  PunchRow,
  ReviewText,
  SERIF,
  SingleFrame,
  SingleImage,
  SinglePosterProps,
  StarRating,
  TICKET_H_COVER_W,
  TICKET_H_SIDE_PUNCHES,
  TearNotch,
  buildTicketMaskImage,
  isBlurStage,
  singlePosterHeight,
  ticketBodyWidth,
  ticketMaskStyle,
  ticketStageColor,
} from "./shared";

/* 模板 01 · CINEMA TICKET（电影票根版）
 * 排版与比例完全对齐书籍票根：同宽票身 + 满宽海报完整展示 + 粗黑体片名
 * + 影片档案网格 + 评分行 + 序号块；内容垂直居中，过高自动压缩海报。
 */

const TICKET_W = 780; // 票根宽度（与书籍票根一致）
const TICKET_MARGIN = 76; // 上下留白（与书籍票根一致）
const PAD_X = 52;
const POSTER_W = 676; // 海报完整展示，左右留白与文字边距一致（与书籍封面同宽）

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
  // 清单序号：手工填写的年度/累计，留空项不展示
  const mSerial = manualSerial(meta);

  const split = meta.ticketVariant === "split";
  const horizontal = meta.ticketVariant === "horizontal";

  // 透明模式：测量票身高度与撕票线位置，动态生成打孔 mask
  const bodyRef = useRef<HTMLDivElement>(null);
  const tearRef = useRef<HTMLDivElement>(null);
  const [metrics, setMetrics] = useState({ width: 0, height: 0, tearY: 0, tearX: 0 });
  useLayoutEffect(() => {
    if (!transparent) return;
    const body = bodyRef.current;
    const tear = tearRef.current;
    if (!body || !tear) return;
    const update = () => {
      setMetrics({ width: body.offsetWidth, height: body.offsetHeight, tearY: tear.offsetTop, tearX: tear.offsetLeft });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(body);
    return () => ro.disconnect();
  }, [transparent]);
  const maskStyle = transparent
    ? ticketMaskStyle(
        metrics.width > 0 && metrics.height > 0
          ? buildTicketMaskImage(
              metrics.width,
              metrics.height,
              metrics.tearY,
              horizontal ? TICKET_H_SIDE_PUNCHES : 15,
              13,
              20,
              horizontal ? metrics.tearX : undefined,
            )
          : undefined,
      )
    : {};

  // 横向排版：海报高度 = 票身高度（由右半信息区决定），宽度 = 高度 × 海报原始比例
  const infoRef = useRef<HTMLDivElement>(null);
  const [infoH, setInfoH] = useState(0);
  const [coverRatio, setCoverRatio] = useState<number | null>(null);
  useLayoutEffect(() => {
    if (!horizontal) return;
    const info = infoRef.current;
    if (!info) return;
    const update = () => setInfoH(info.offsetHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(info);
    return () => ro.disconnect();
  }, [horizontal]);
  useEffect(() => {
    if (!horizontal || !work.cover) return;
    let cancelled = false;
    const im = new Image();
    im.onload = () => {
      if (!cancelled && im.naturalHeight > 0) setCoverRatio(im.naturalWidth / im.naturalHeight);
    };
    im.src = work.cover;
    return () => {
      cancelled = true;
    };
  }, [horizontal, work.cover]);
  const hCoverW = infoH > 0 && coverRatio ? Math.round(infoH * coverRatio) : TICKET_H_COVER_W;

  const stage = transparent ? undefined : ticketStageColor(p);

  // 片名 + 上映年份：经典排版位于撕票线上方，上下分栏排版位于下半信息区
  const titleNode = (
    <div
      style={{
        fontFamily: CN_SANS,
        fontWeight: 700,
        fontSize: 58,
        lineHeight: 1.25,
        color: p.textPrimary,
        marginTop: horizontal ? 0 : 36,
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
  );

  return (
    <div
      ref={bodyRef}
      style={{
        position: "relative",
        width: horizontal ? "fit-content" : "100%",
        background: p.surface,
        borderRadius: 6,
        padding: horizontal ? 0 : split ? "0 0 44px" : `48px ${PAD_X}px 44px`,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: horizontal ? "row" : "column",
        alignItems: horizontal ? "stretch" : undefined,
        ...maskStyle,
      }}
    >
      {/* 外圈齿孔：横向排版位于左右两侧；其余位于上下两边。透明模式统一由 mask 打孔 */}
      {!transparent && stage ? (
        horizontal ? (
          <>
            <PunchColumn p={p} count={TICKET_H_SIDE_PUNCHES} hole={26} holeColor={stage} style={{ left: -13 }} />
            <PunchColumn p={p} count={TICKET_H_SIDE_PUNCHES} hole={26} holeColor={stage} style={{ right: -13 }} />
          </>
        ) : (
          <>
            <PunchRow p={p} count={15} hole={26} holeColor={stage} style={{ top: -13 }} />
            <PunchRow p={p} count={15} hole={26} holeColor={stage} style={{ bottom: -13 }} />
          </>
        )
      ) : null}

      {/* 海报：横向排版高度与票身一致、宽度按原始比例动态变化；上下分栏铺满票身宽度；经典排版居中 */}
      {horizontal ? (
        <div style={{ width: hCoverW, flex: "none" }}>
          <SingleImage
            work={work}
            p={p}
            fit="contain"
            label="MOVIE POSTER"
            style={{ width: hCoverW, height: infoH > 0 ? infoH : undefined, border: "none" }}
          />
        </div>
      ) : split ? (
        <div style={{ flex: "none", overflow: "hidden" }}>
          <SingleImage
            work={work}
            p={p}
            fit="contain"
            label="MOVIE POSTER"
            style={{ width: "100%", border: "none" }}
          />
        </div>
      ) : (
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
      )}

      {!split && !horizontal ? titleNode : null}

      {/* 撕票线：横向排版为竖向虚线 + 票身上下打孔；其余为横向虚线 + 左右打孔 */}
      <div
        ref={tearRef}
        style={
          horizontal
            ? { position: "relative", flex: "none", alignSelf: "stretch", display: "flex" }
            : { position: "relative", marginTop: split ? 0 : 28, flex: "none" }
        }
      >
        {!transparent && stage ? (
          horizontal ? (
            <>
              <TearNotch p={p} size={40} holeColor={stage} style={{ left: -19, top: -20 }} />
              <TearNotch p={p} size={40} holeColor={stage} style={{ left: -19, bottom: -20 }} />
            </>
          ) : (
            <>
              <TearNotch p={p} size={40} holeColor={stage} style={{ left: split ? -20 : -(PAD_X + 20), top: -20 }} />
              <TearNotch p={p} size={40} holeColor={stage} style={{ right: split ? -20 : -(PAD_X + 20), top: -20 }} />
            </>
          )
        ) : null}
        <DashedRule p={p} vertical={horizontal} />
      </div>

      {/* 信息区：横向排版为右半栏；上下分栏自带左右内边距；经典排版用 contents 不改变布局 */}
      <div
        ref={infoRef}
        style={
          horizontal
            ? {
                flex: "none",
                width: 638,
                boxSizing: "border-box",
                padding: "40px 46px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
              }
            : split
              ? { padding: `0 ${PAD_X}px`, display: "flex", flexDirection: "column" }
              : { display: "contents" }
        }
      >
        {split || horizontal ? titleNode : null}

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

          {/* 观影清单序号：分割线 + 年度 / 累计（手工填写优先；未编辑回退自动计数；手动清空的项不展示） */}
          {serial && (!mSerial.yearCleared || !mSerial.totalCleared) ? (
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
                  {!mSerial.yearCleared ? (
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
                        {mSerial.year ? formatSerial(mSerial.year) : String(serial.index).padStart(2, "0")}
                      </span>
                    </span>
                  ) : null}
                  {!mSerial.totalCleared ? (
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
                        {mSerial.total ? formatSerial(mSerial.total) : String(serial.allIndex).padStart(2, "0")}
                      </span>
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}
      </div>
    </div>
  );
}

/** 电影票根完整海报：衬纸画布（stage 对比色）+ 垂直居中的票根主体。 */
export function FilmTicket(props: SinglePosterProps) {
  const posterH = singlePosterHeight("film_ticket", props.work, props.meta, props.serial);
  const stage = ticketStageColor(props.palette);
  const bodyW = ticketBodyWidth(props.meta);
  const horizontal = props.meta.ticketVariant === "horizontal";
  // 氛围衬纸：画布背景改为封面放大模糊，票根打孔真实透出背景（transparent 复用 mask 挖孔）
  const blur = isBlurStage(props.meta);
  return (
    <SingleFrame
      p={props.palette}
      height={posterH}
      noise={false}
      style={{ background: stage, width: horizontal ? "fit-content" : 1242, minWidth: horizontal ? 1242 : undefined }}
    >
      {blur ? <BlurredCoverBackdrop work={props.work} stage={stage} /> : null}
      {/* 定位容器：横向票根按内容宽度居中，其余票根垂直居中 */}
      <div
        style={
          horizontal
            ? {
                // 正常流让票身与左右留白撑开画布；不足 1242 时保持 4:3 基准宽度
                width: "fit-content",
                minWidth: 1242,
                minHeight: "100%",
                boxSizing: "border-box",
                padding: TICKET_MARGIN,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }
            : {
                position: "absolute",
                left: (1242 - bodyW) / 2,
                width: bodyW,
                top: TICKET_MARGIN,
                bottom: TICKET_MARGIN,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                // 模糊背景上给票身加投影，增强「实体票浮于背景」的层次
                filter: blur ? "drop-shadow(0 18px 40px rgba(0,0,0,0.28))" : undefined,
              }
        }
      >
        <FilmTicketBody {...props} transparent={blur || undefined} />
      </div>
    </SingleFrame>
  );
}

export default FilmTicket;
