"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { searchBooks, type SearchResult } from "@/lib/reading-journal/search";
import type { JournalBook } from "@/lib/reading-journal/types";
import { ACCENT, LINE, SOFT } from "./pages/shared";

const TYPE_META: Record<SearchResult["type"], { en: string; cn: string }> = {
  book: { en: "BOOKS", cn: "书籍" },
  quote: { en: "QUOTES", cn: "书摘" },
  thought: { en: "THOUGHTS", cn: "阅读想法" },
  review: { en: "REVIEWS", cn: "书评" },
};

/** 全局搜索面板：实时搜索、分组结果、关键词高亮、点击跳转 */
export function SearchPanel({
  open,
  books,
  onClose,
  onJump,
}: {
  open: boolean;
  books: JournalBook[];
  onClose: () => void;
  onJump: (bookId: string, specId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  const results = useMemo(() => searchBooks(books, query), [books, query]);
  const groups = useMemo(() => {
    const order: SearchResult["type"][] = ["book", "quote", "thought", "review"];
    return order
      .map((type) => ({ type, items: results.filter((r) => r.type === type) }))
      .filter((g) => g.items.length > 0);
  }, [results]);

  if (!open) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        background: "rgba(37,42,43,.28)",
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        paddingTop: 70,
        padding: "70px 20px 20px",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: 560,
          maxHeight: "78vh",
          display: "flex",
          flexDirection: "column",
          background: "#FFFFFF",
          color: "#252A2B",
          boxShadow: "0 24px 60px rgba(37,42,43,.18)",
          borderRadius: 3,
        }}
      >
        {/* 搜索框 */}
        <div
          style={{
            padding: "14px 18px",
            borderBottom: `1px solid ${LINE}`,
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <span style={{ color: SOFT, fontSize: 13 }}>⌕</span>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索书名、作者、书摘、想法、书评…"
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              background: "transparent",
              fontSize: 14,
              letterSpacing: ".04em",
              color: "#252A2B",
              fontFamily: "var(--font-noto-sans-sc), sans-serif",
            }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              style={{ background: "none", border: "none", color: SOFT, cursor: "pointer" }}
            >
              ✕
            </button>
          )}
        </div>

        {/* 结果 */}
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "10px 18px 18px" }}>
          {query.trim() === "" ? (
            <div
              style={{
                padding: "34px 0",
                textAlign: "center",
                fontSize: 12,
                color: SOFT,
                letterSpacing: ".08em",
              }}
            >
              输入关键词，在手账里找到那段文字
            </div>
          ) : results.length === 0 ? (
            <div style={{ padding: "34px 0", textAlign: "center", fontSize: 12, color: SOFT }}>
              没有找到与「{query.trim()}」相关的内容
            </div>
          ) : (
            groups.map((group) => {
              const meta = TYPE_META[group.type];
              return (
                <div key={group.type} style={{ marginTop: 12 }}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 6 }}>
                    <span
                      style={{
                        fontSize: 9,
                        letterSpacing: ".26em",
                        color: ACCENT,
                        fontFamily: "var(--font-inter), sans-serif",
                      }}
                    >
                      {meta.en}
                    </span>
                    <span style={{ fontSize: 10, color: SOFT, letterSpacing: ".1em" }}>
                      {meta.cn}（{group.items.length}）
                    </span>
                  </div>
                  {group.items.map((r, i) => (
                    <button
                      key={`${r.bookId}-${r.specId}-${i}`}
                      type="button"
                      onClick={() => onJump(r.bookId, r.specId)}
                      style={{
                        width: "100%",
                        display: "flex",
                        gap: 10,
                        alignItems: "center",
                        textAlign: "left",
                        padding: "8px 10px",
                        background: "transparent",
                        border: "none",
                        borderBottom: `1px solid ${LINE}`,
                        cursor: "pointer",
                        color: "inherit",
                      }}
                    >
                      <div style={{ width: 26, height: 36, flexShrink: 0, background: "#EEF0EF", overflow: "hidden" }}>
                        {r.coverUrl && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={r.coverUrl}
                            alt=""
                            loading="lazy"
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            letterSpacing: ".03em",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {r.bookTitle}
                          {r.pageNumber != null && (
                            <span
                              style={{
                                fontWeight: 400,
                                fontSize: 10,
                                color: SOFT,
                                marginLeft: 8,
                                fontFamily: "var(--font-inter), sans-serif",
                              }}
                            >
                              P.{r.pageNumber}
                            </span>
                          )}
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            color: "#3D4446",
                            lineHeight: 1.7,
                            overflow: "hidden",
                            display: "WebkitBoxOrient",
                            verticalAlign: "top",
                          }}
                        >
                          <Highlight text={r.snippet} query={r.matchText} />
                        </div>
                      </div>
                      <span
                        style={{
                          flexShrink: 0,
                          fontSize: 9,
                          letterSpacing: ".1em",
                          color: ACCENT,
                          border: "1px solid rgba(62,95,85,.35)",
                          padding: "1px 6px",
                          borderRadius: 2,
                        }}
                      >
                        {meta.cn}
                      </span>
                    </button>
                  ))}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

/** 关键词高亮（不区分大小写） */
function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === query.toLowerCase() ? (
          <mark key={i} style={{ background: "rgba(62,95,85,.18)", color: "inherit", padding: "0 1px" }}>
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}
