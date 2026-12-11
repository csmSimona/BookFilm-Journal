import { useState } from "react";
import { bookYear } from "@/lib/reading-journal/paginate";
import type { JournalBook } from "@/lib/reading-journal/types";
import type { TocOrder } from "@/lib/reading-journal/merge";
import { ACCENT, ACCENT_SOFT, LINE, SOFT } from "./pages/shared";

/**
 * 两级目录：第一级年份（含每年读完数量、可折叠），第二级书名（点击跳书）。
 * 排序可切换：从旧到新（默认）/ 从新到旧；「未分类」始终在最后，同年按读完时间同向排序。
 * 排序状态由父层（ReadingJournalApp）管理——目录与正文装订顺序共用同一来源。
 * 视觉：中性色基底，选中态使用强调色。
 */
export function TocDrawer({
  books,
  currentBookId,
  order,
  onOrderChange,
  onSelect,
}: {
  books: JournalBook[];
  currentBookId: string | null;
  order: TocOrder;
  onOrderChange: (order: TocOrder) => void;
  onSelect: (id: string) => void;
}) {
  const groups = groupByYear(books, order);
  // 默认展开当前书所在年份；无则展开最靠近顶部的内容年份
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    const current = currentBookId ? books.find((b) => b.id === currentBookId) : undefined;
    if (current) {
      const y = bookYear(current);
      const label = y ? String(y) : "未分类";
      if (groups.some((g) => g.label === label)) return new Set([label]);
    }
    const first = groups[0]?.label;
    return new Set(first && first !== "未分类" ? [first] : groups.length ? [groups[0].label] : []);
  });

  return (
    <div style={{ padding: "18px 14px 24px", overflowY: "auto", height: "100%" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "4px 10px 14px",
        }}
      >
        <div
          style={{
            fontSize: 9,
            letterSpacing: ".26em",
            color: SOFT,
            fontFamily: "var(--font-inter), sans-serif",
          }}
        >
          CONTENTS · 目录
        </div>
        <button
          type="button"
          onClick={() => onOrderChange(order === "asc" ? "desc" : "asc")}
          title={order === "asc" ? "当前：从旧到新，点击切换为从新到旧" : "当前：从新到旧，点击切换为从旧到新"}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 5,
            fontSize: 9,
            letterSpacing: ".1em",
            color: SOFT,
            background: "transparent",
            border: "1px solid transparent",
            borderRadius: 3,
            padding: "3px 6px",
            cursor: "pointer",
            fontFamily: "var(--font-inter), sans-serif",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = ACCENT;
            e.currentTarget.style.borderColor = LINE;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = SOFT;
            e.currentTarget.style.borderColor = "transparent";
          }}
        >
          <span style={{ fontSize: 10 }}>{order === "asc" ? "↑" : "↓"}</span>
          {order === "asc" ? "旧 → 新" : "新 → 旧"}
        </button>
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

/**
 * 年份分组：按 bookYear 归档；「未分类」固定在最后。
 * order="asc"（旧→新）：年份与同年书籍均按时间升序（books 传入时已按读完时间升序）。
 * order="desc"（新→旧）：整体倒序。
 */
function groupByYear(
  books: JournalBook[],
  order: TocOrder,
): { label: string; books: JournalBook[] }[] {
  const map = new Map<string, JournalBook[]>();
  for (const book of books) {
    const y = bookYear(book);
    const label = y ? String(y) : "未分类";
    const list = map.get(label) ?? [];
    list.push(book);
    map.set(label, list);
  }
  const groups = [...map.entries()]
    .sort((a, b) => {
      if (a[0] === "未分类") return 1;
      if (b[0] === "未分类") return -1;
      return Number(a[0]) - Number(b[0]);
    })
    .map(([label, list]) => ({ label, books: list }));
  if (order === "desc") {
    // 「未分类」仍在最后，其余整体倒序；同年书籍顺序也倒过来（新读完的在前）
    const uncategorized = groups.filter((g) => g.label === "未分类");
    const rest = groups.filter((g) => g.label !== "未分类").reverse();
    return [...rest, ...uncategorized].map((g) => ({ ...g, books: [...g.books].reverse() }));
  }
  return groups;
}
