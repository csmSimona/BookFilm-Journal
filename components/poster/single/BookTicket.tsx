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

/* 模板 01 · TICKET ARCHIVE（票根收藏版）
 * 参照实体收藏票根：宽票根 + 满宽大封面 + 粗黑体书名 + 出版档案网格 + 十星评分。
 * 左右两侧大半圆打孔、上下邮票齿孔；内容垂直居中，过高自动压缩封面。
 */

const TICKET_W = 780; // 票根宽度
const TICKET_MARGIN = 76; // 上下留白
const PAD_X = 52;
const COVER_W = 676; // 封面完整展示，左右留白与文字边距一致（780 - 676*2/2 = 52）

/**
 * 书籍票根主体（票身）：衬纸画布模式与仅票根模式共用。
 * transparent = true 时不渲染衬纸色打孔圆片，改为在票身上用 mask 挖出真透明孔洞
 * （上下齿孔 + 撕票线两端半圆），用于「仅票根导出（透明背景）」。
 */
export function BookTicketBody({
  work,
  meta,
  palette: p,
  serial,
  transparent = false,
}: SinglePosterProps & { transparent?: boolean }) {
  // 阅读时间：两侧都有显示区间（堆叠排版）；只有一侧时只显示那一个，
  // label 按实际数据命名（读完日期 / 开始阅读），label 与值同行内联展示；
  // 只有读完日期且未含年份时，补上作品归档年份（如 07.04 → 2025.07.04）
  const readEndDisplay =
    !meta.readStart && meta.readEnd && serial?.year && !/^\d{4}/.test(meta.readEnd)
      ? `${serial.year}.${meta.readEnd}`
      : meta.readEnd;
  const readRange =
    meta.readStart && meta.readEnd
      ? `${meta.readStart} ~ ${meta.readEnd}`
      : (meta.readStart || readEndDisplay);
  const readInline = !(meta.readStart && meta.readEnd);
  const readLabel = meta.readStart && meta.readEnd
    ? "阅读时间:"
    : meta.readEnd
      ? "读完日期:"
      : "开始阅读:";

  const authorLine = work.creator ? `${work.creator} 著` : undefined;
  // 清单序号：手工填写的年度/累计，留空项不展示
  const mSerial = manualSerial(meta);
  const pubLine = [
    meta.translator ? `${meta.translator} 译` : null,
    meta.publisher ? `${meta.publisher} 出版` : null,
  ]
    .filter(Boolean)
    .join("  |  ");

  const facts: [string, string | number | undefined, boolean?][] = [
    ["ISBN:", meta.isbn],
    ["字数:", meta.wordCount],
    [readLabel, readRange, readInline],
    ["阅读时长:", meta.readDays],
  ];
  const shownFacts = facts.filter(
    ([, value]) => value !== undefined && String(value).trim() !== "",
  );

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

  const stage = transparent ? undefined : ticketStageColor(p);

  // 横向排版：封面高度 = 票身高度（由右半信息区决定），宽度 = 高度 × 封面原始比例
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

  // 书名 + 出版年份（粗黑体）：经典排版位于撕票线上方，上下分栏排版位于下半信息区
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

      {/* 封面：横向排版高度与票身一致、宽度按原始比例动态变化；上下分栏铺满票身宽度；经典排版居中 */}
      {horizontal ? (
        <div style={{ width: hCoverW, flex: "none" }}>
          <SingleImage
            work={work}
            p={p}
            fit="contain"
            label="BOOK COVER"
            style={{ width: hCoverW, height: infoH > 0 ? infoH : undefined, border: "none" }}
          />
        </div>
      ) : split ? (
        <div style={{ flex: "none", overflow: "hidden" }}>
          <SingleImage
            work={work}
            p={p}
            fit="contain"
            label="BOOK COVER"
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
            // ratio={0.72}
            fit="contain"
            label="BOOK COVER"
            style={{ width: COVER_W, border: "none" }}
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

          {/* 著者 / 译者 · 出版社（两行紧凑排版） */}
          {(authorLine || pubLine) && (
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
              {authorLine}
              {pubLine ? (
                <div>{pubLine}</div>
              ) : null}
            </div>
          )}

          {/* 出版档案网格：粗体标签 + 值 */}
          {shownFacts.length > 0 && (
            <div
              style={{
                marginTop: 30,
                display: "grid",
                gridTemplateColumns: horizontal ? "1fr 1fr" : "1fr 1fr 1fr",
                columnGap: 32,
                rowGap: 26,
                flex: "none",
              }}
            >
              {shownFacts.map(([label, value, inline]) =>
                inline ? (
                  // 内联模式：label 与值同一行（如「读完日期: 07.04」），占两列宽度
                  <div
                    key={label}
                    style={{
                      minWidth: 0,
                      gridColumn: "span 2",
                      display: "flex",
                      alignItems: "baseline",
                      gap: 10,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: CN_SANS,
                        fontWeight: 700,
                        fontSize: 28,
                        color: p.textPrimary,
                        letterSpacing: "0.02em",
                        flex: "none",
                      }}
                    >
                      {label}
                    </span>
                    <span
                      style={{
                        fontFamily: CN_SANS,
                        fontSize: 28,
                        lineHeight: 1.5,
                        color: p.textPrimary,
                        letterSpacing: "0.01em",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {String(value)}
                    </span>
                  </div>
                ) : (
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
                ),
              )}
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

          {/* 评论：完整展示不截断；过长时由画布自动加高容纳 */}
          <ReviewText
            meta={meta}
            work={work}
            p={p}
            baseSize={30}
            style={{ marginTop: 26, flex: "none" }}
          />

          {/* 阅读清单序号：分割线 + 年度 / 累计（手工填写优先；未编辑回退自动计数；手动清空的项不展示） */}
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
                  READING LIST · {serial.year}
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

/** 书籍票根完整海报：衬纸画布（stage 对比色）+ 垂直居中的票根主体。 */
export function BookTicket(props: SinglePosterProps) {
  const posterH = singlePosterHeight("book_ticket", props.work, props.meta, props.serial);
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
      {/* 定位容器：票根在其中垂直居中 */}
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
        <BookTicketBody {...props} transparent={blur || undefined} />
      </div>
    </SingleFrame>
  );
}

export default BookTicket;
