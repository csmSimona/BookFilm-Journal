import { useState } from "react";
import { bookYear } from "@/lib/reading-journal/paginate";
import type { JournalBook } from "@/lib/reading-journal/types";
import { ACCENT, ACCENT_SOFT, LINE, SOFT } from "./pages/shared";

/**
 * 两级目录：第一级年份（含每年读完数量、可折叠），第二级书名（点击跳书）。
 * 年份升序（从早到晚，未分类最后），同年按 books 已排序顺序（读完时间升序）展示。
 * 视觉：中性色基底，选中态使用强调色。
 */
export function TocDrawer({
  books,
  currentBookId,
  onSelect,
}: {
  books: JournalBook[];
  currentBookId: string | null;
  onSelect: (id: string) => void;
}) {
  const groups = groupByYear(books);
  // 默认展开当前书所在年份；无则展开最新（最后一个）年份
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    const current = currentBookId ? books.find((b) => b.id === currentBookId) : undefined;
    if (current) {
      const y = bookYear(current);
      const label = y ? String(y) : "未分类";
      if (groups.some((g) => g.label === label)) return new Set([label]);
    }
    const last = groups[groups.length - 1]?.label;
    return new Set(last && last !== "未分类" ? [last] : groups.length ? [groups[0].label] : []);
  });

  return (
    <div style={{ padding: "18px 14px 24px", overflowY: "auto", height: "100%" }}>
      <div
        style={{
          fontSize: 9,
          letterSpacing: ".26em",
          color: SOFT,
          fontFamily: "var(--font-inter), sans-serif",
          padding: "4px 10px 14px",
        }}
      >
        CONTENTS · 目录
      </div>
      {groups.length === 0 && <div style={{ padding: "8px 10px", fontSize: 12, color: SOFT }}>暂无书籍</div>}
      {groups.map((group) => {
        const isOpen = expanded.has(group.label);
        return (
          <div key={group.label} style={{ marginBottom: 2 }}>
            <button
              type="button"
              onClick={() =>
                setExpanded((prev) => {
                  const next = new Set(prev);
                  if (next.has(group.label)) next.delete(group.label);
                  else next.add(group.label);
                  return next;
                })
              }
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "9px 10px",
                fontSize: 13,
                fontWeight: 600,
                color: "#252A2B",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                letterSpacing: ".06em",
                textAlign: "left",
              }}
            >
              <span>
                <span
                  style={{
                    display: "inline-block",
                    marginRight: 8,
                    fontSize: 9,
                    color: "#B4BAB9",
                    transition: "transform .2s",
                    transform: isOpen ? "rotate(90deg)" : "none",
                  }}
                >
                  ▶
                </span>
                {group.label}
              </span>
              <span style={{ fontSize: 10, color: SOFT, letterSpacing: ".1em" }}>{group.books.length} 本</span>
            </button>
            {isOpen && (
              <div>
                {group.books.map((book) => {
                  const active = book.id === currentBookId;
                  return (
                    <button
                      key={book.id}
                      type="button"
                      onClick={() => onSelect(book.id)}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "7px 10px 7px 30px",
                        fontSize: 12,
                        color: active ? ACCENT : "#3D4446",
                        background: active ? ACCENT_SOFT : "transparent",
                        border: "none",
                        borderLeft: active ? `2px solid ${ACCENT}` : "2px solid transparent",
                        cursor: "pointer",
                        textAlign: "left",
                        letterSpacing: ".04em",
                      }}
                    >
                      <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {book.title}
                      </span>
                      {book.finishDate && (
                        <span
                          style={{
                            fontSize: 9,
                            color: active ? "rgba(62,95,85,.6)" : "#B4BAB9",
                            flexShrink: 0,
                            fontFamily: "var(--font-inter), sans-serif",
                          }}
                        >
                          {book.finishDate.slice(5).replace("-", "/")}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** 年份分组：按 bookYear 归档；年份升序（从早到晚），「未分类」固定在最后 */
function groupByYear(books: JournalBook[]): { label: string; books: JournalBook[] }[] {
  const map = new Map<string, JournalBook[]>();
  for (const book of books) {
    const y = bookYear(book);
    const label = y ? String(y) : "未分类";
    const list = map.get(label) ?? [];
    list.push(book);
    map.set(label, list);
  }
  return [...map.entries()]
    .sort((a, b) => {
      if (a[0] === "未分类") return 1;
      if (b[0] === "未分类") return -1;
      return Number(a[0]) - Number(b[0]);
    })
    .map(([label, list]) => ({ label, books: list }));
}
