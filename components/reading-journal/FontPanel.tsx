"use client";

import { useEffect, useRef } from "react";
import { ACCENT, LINE, SOFT } from "./pages/shared";

/**
 * 正文字体切换面板（工具栏弹出层）：
 * 项目内置手写体 or 系统字体预设。仅影响网页笔记本渲染；
 * 导出文件的字体由导出对话框的「内嵌手写字体」开关独立控制。
 */
export const FONT_OPTIONS: { id: FontChoice; label: string; stack: string }[] = [
  { id: "hand", label: "手写体", stack: "var(--font-hand), var(--font-noto-sans-sc), sans-serif" },
  { id: "song", label: "宋体", stack: 'Georgia, "Songti SC", "Noto Serif SC", SimSun, serif' },
  { id: "hei", label: "黑体", stack: '-apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif' },
  { id: "kai", label: "楷体", stack: '"Kaiti SC", STKaiti, KaiTi, "FZKai-Z03S", serif' },
];

export type FontChoice = "hand" | "song" | "hei" | "kai";

/** 取选项（未知 id 回退手写体） */
export function fontOption(id: string | null | undefined) {
  return FONT_OPTIONS.find((f) => f.id === id) ?? FONT_OPTIONS[0];
}

export function FontPanel({
  open,
  value,
  onChange,
  onClose,
}: {
  open: boolean;
  value: FontChoice;
  onChange: (next: FontChoice) => void;
  onClose: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  // 点击面板外部关闭
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={rootRef}
      style={{
        position: "absolute",
        top: "calc(100% + 10px)",
        right: 0,
        zIndex: 50,
        width: 300,
        padding: "14px 16px",
        background: "#FFFFFF",
        border: `1px solid ${LINE}`,
        boxShadow: "0 16px 44px rgba(37,42,43,.18)",
        fontFamily: "var(--font-noto-serif-sc), serif",
      }}
    >
      <div style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: ".08em", marginBottom: 10 }}>
        正文字体
      </div>
      <div style={{ fontSize: 10.5, color: SOFT, letterSpacing: ".04em", marginBottom: 10, lineHeight: 1.7 }}>
        仅改变笔记本页面的阅读字体，即时生效并记住偏好；导出文件的字体在导出时单独选择。
      </div>
      <div style={{ display: "grid", gap: 6 }}>
        {FONT_OPTIONS.map((f) => {
          const active = value === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onChange(f.id)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                padding: "8px 12px",
                cursor: "pointer",
                border: `1px solid ${active ? ACCENT : LINE}`,
                background: active ? "rgba(62,95,85,.08)" : "#FFFFFF",
                color: "#252A2B",
                textAlign: "left",
                transition: "all .12s ease",
              }}
            >
              <span style={{ fontFamily: f.stack, fontSize: 14.5, lineHeight: 1.5, flex: 1 }}>
                字体预览 · Reading Journal 123
              </span>
              <span
                style={{
                  flexShrink: 0,
                  fontSize: 11,
                  letterSpacing: ".06em",
                  color: active ? ACCENT : SOFT,
                  fontWeight: active ? 700 : 400,
                }}
              >
                {f.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
