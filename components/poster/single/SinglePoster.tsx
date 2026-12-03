"use client";

import type { SingleTemplateId } from "@/lib/types";
import { BookArchive } from "./BookArchive";
import { BookEditorial } from "./BookEditorial";
import { BookTicket } from "./BookTicket";
import { TicketOnlyPoster } from "./TicketOnlyPoster";
import type { SinglePosterProps } from "./shared";
import { FilmArchive } from "./FilmArchive";
import { FilmEditorial } from "./FilmEditorial";
import { FilmTicket } from "./FilmTicket";

const BOOK_TEMPLATES: SingleTemplateId[] = [
  "book_ticket",
  "book_editorial",
  "book_archive",
];

/** 单本作品海报统一入口：按模板 id 分发到独立布局组件。 */
export function SinglePoster({
  template,
  work,
  meta,
  palette,
  serial,
  ticketOnly = false,
}: SinglePosterProps & { template: SingleTemplateId; ticketOnly?: boolean }) {
  const props = { work, meta, palette, serial };
  const resolved: SingleTemplateId = BOOK_TEMPLATES.includes(template)
    ? template
    : ["film_ticket", "film_editorial", "film_archive"].includes(template)
      ? template
      : "book_ticket";

  // 仅票根模式：去掉衬纸画布，只渲染票根本体（打孔透明），用于透明背景导出
  if (ticketOnly) {
    return <TicketOnlyPoster template={resolved} {...props} />;
  }

  switch (resolved) {
    case "book_editorial":
      return <BookEditorial {...props} />;
    case "book_archive":
      return <BookArchive {...props} />;
    case "film_ticket":
      return <FilmTicket {...props} />;
    case "film_editorial":
      return <FilmEditorial {...props} />;
    case "film_archive":
      return <FilmArchive {...props} />;
    case "book_ticket":
    default:
      return <BookTicket {...props} />;
  }
}
