"use client";

import type { SingleTemplateId } from "@/lib/types";
import { ticketBodyWidth } from "./shared";
import type { SinglePosterProps } from "./shared";
import { BookTicketBody } from "./BookTicket";
import { FilmTicketBody } from "./FilmTicket";

/**
 * 仅票根模式：只渲染票根本体（无衬纸画布），宽度为票身宽，高度随内容自适应。
 * 打孔位置（上下齿孔 + 撕票线两端半圆）通过 mask 挖出真透明，
 * 配合 html-to-image 的 toPng 可导出透明背景的票根图片。
 */
export function TicketOnlyPoster({
  template,
  work,
  meta,
  palette,
  serial,
}: SinglePosterProps & { template: SingleTemplateId }) {
  const bodyProps = { work, meta, palette, serial };
  const horizontal = meta.ticketVariant === "horizontal";
  return (
    <div style={{ width: horizontal ? "fit-content" : ticketBodyWidth(meta), position: "relative" }}>
      {template === "film_ticket" ? (
        <FilmTicketBody {...bodyProps} transparent />
      ) : (
        <BookTicketBody {...bodyProps} transparent />
      )}
    </div>
  );
}
