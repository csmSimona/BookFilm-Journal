"use client";

import { useEffect, useRef } from "react";
import {
  GLYPH_CHOICES,
  MARKER_COLORS,
  MARKER_STYLES,
  effectiveGlyphChar,
  effectiveMarkerColor,
  markerSupportsColor,
  type MarkerSelection,
} from "@/lib/reading-journal/markers";
import { MarkerIcon, markerTextStyle } from "./MarkerIcon";
import { ACCENT, LINE, SOFT } from "./pages/shared";

/**
 * 标识样式配置面板（工具栏弹出层）：
 * 书摘 / 想法两个位置独立选择标识方案，笔记本页面与 EPUB 导出即时共用同一配置。
 */
export function MarkerPanel({
  open,
  markers,
  onChange,
  onClose,
}: {
  open: boolean;
  markers: MarkerSelection;
  onChange: (next: MarkerSelection) => void;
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

  const chip = (kind: "quote" | "thought", def: (typeof MARKER_STYLES)[number]) => {
    const active = markers[kind] === def.id;
    return (
      <button
        key={def.id}
        type="button"
        title={def.compat}
        onClick={() => onChange({ ...markers, [kind]: def.id })}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 5,
          fontSize: 11.5,
          letterSpacing: ".04em",
          padding: "5px 10px",
          cursor: "pointer",
          border: `1px solid ${active ? ACCENT : LINE}`,
          background: active ? "rgba(62,95,85,.08)" : "#FFFFFF",
          color: active ? ACCENT : "#3D4446",
          fontWeight: active ? 600 : 400,
          transition: "all .12s ease",
        }}
      >
        {/* 样式类无前置符号，用样式化的「A」作芯片示意 */}
        {def.mode === "style" ? (
          <span style={{ ...markerTextStyle(def.id), fontSize: 13, lineHeight: 1 }}>A</span>
        ) : (
          <MarkerIcon id={def.id} kind={kind} />
        )}
        {def.label}
      </button>
    );
  };

  /** 经典符号选择行：候选符号芯片 + 自定义输入（当前方案为经典符号时展示） */
  const glyphPicker = (kind: "quote" | "thought") => {
    const field = kind === "quote" ? "glyphQuote" : "glyphThought";
    const current = effectiveGlyphChar(markers, kind);
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap", marginTop: 6, marginLeft: 38 }}>
        {GLYPH_CHOICES[kind].map((sym) => {
          const active = current === sym;
          return (
            <button
              key={sym}
              type="button"
              onClick={() => onChange({ ...markers, [field]: sym })}
              style={{
                minWidth: 26,
                padding: "3px 6px",
                cursor: "pointer",
                fontSize: 13,
                lineHeight: 1.3,
                border: `1px solid ${active ? ACCENT : LINE}`,
                background: active ? "rgba(62,95,85,.08)" : "#FFFFFF",
                color: active ? ACCENT : "#3D4446",
                fontWeight: active ? 600 : 400,
                transition: "all .12s ease",
              }}
            >
              {sym}
            </button>
          );
        })}
        <input
          type="text"
          value={markers[field] ?? ""}
          maxLength={2}
          placeholder="自定"
          title="输入任意字符作为标识符号（清空则用默认符号）"
          onChange={(e) => {
            const v = e.target.value.trim().slice(0, 2);
            onChange({ ...markers, [field]: v || undefined });
          }}
          style={{
            width: 46,
            padding: "3px 6px",
            fontSize: 12,
            textAlign: "center",
            border: `1px solid ${GLYPH_CHOICES[kind].includes(current) ? LINE : ACCENT}`,
            background: "#FFFFFF",
            color: "#252A2B",
            fontFamily: "inherit",
          }}
        />
      </div>
    );
  };

  /** 颜色选择行：预设色板 + 自定义取色器（所选方案支持颜色时展示） */
  const colorPicker = (kind: "quote" | "thought") => {
    const field = kind === "quote" ? "quoteColor" : "thoughtColor";
    const current = effectiveMarkerColor(markers, kind);
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginTop: 6, marginLeft: 38 }}>
        {MARKER_COLORS.map((c) => {
          const active = current.toLowerCase() === c.value.toLowerCase();
          return (
            <button
              key={c.value}
              type="button"
              title={c.name}
              onClick={() => onChange({ ...markers, [field]: c.value })}
              style={{
                width: 20,
                height: 20,
                borderRadius: "50%",
                cursor: "pointer",
                border: `2px solid ${active ? "#252A2B" : "transparent"}`,
                boxShadow: `0 0 0 1px ${active ? "#252A2B" : "rgba(0,0,0,.12)"} inset`,
                background: c.value,
                padding: 0,
                transition: "all .12s ease",
              }}
            />
          );
        })}
        <input
          type="color"
          value={current}
          title="自定义颜色"
          onChange={(e) => onChange({ ...markers, [field]: e.target.value })}
          style={{
            width: 24,
            height: 22,
            padding: 0,
            border: `1px solid ${MARKER_COLORS.some((c) => c.value.toLowerCase() === current.toLowerCase()) ? "transparent" : "#252A2B"}`,
            borderRadius: "50%",
            cursor: "pointer",
            background: "none",
          }}
        />
        <span style={{ fontSize: 10.5, color: SOFT, marginLeft: 2 }}>标识颜色</span>
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      style={{
        position: "absolute",
        top: "calc(100% + 10px)",
        right: 0,
        zIndex: 50,
        width: 460,
        padding: "16px 18px",
        background: "#FFFFFF",
        border: `1px solid ${LINE}`,
        boxShadow: "0 16px 44px rgba(37,42,43,.18)",
        fontFamily: "var(--font-noto-serif-sc), serif",
      }}
    >
      <div style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: ".08em", marginBottom: 10 }}>
        书摘 / 想法标识
      </div>
      <div style={{ fontSize: 10.5, color: SOFT, letterSpacing: ".04em", marginBottom: 12, lineHeight: 1.7 }}>
        配置即时应用到笔记本页面，并随 EPUB 导出打包。
      </div>

      {(["quote", "thought"] as const).map((kind) => {
        const def = MARKER_STYLES.find((m) => m.id === markers[kind])!;
        const warned = def.id === "emoji";
        return (
          <div key={kind} style={{ marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ flexShrink: 0, width: 30, fontSize: 12, color: "#3D4446", letterSpacing: ".06em" }}>
                {kind === "quote" ? "书摘" : "想法"}
              </span>
              {MARKER_STYLES.map((m) => chip(kind, m))}
            </div>
            {markers[kind] === "glyph" && glyphPicker(kind)}
            {markerSupportsColor(markers[kind]) && colorPicker(kind)}
            <div
              style={{
                fontSize: 10.5,
                color: warned ? "#A2662A" : SOFT,
                letterSpacing: ".03em",
                marginTop: 5,
                marginLeft: 38,
                lineHeight: 1.6,
              }}
            >
              {def.compat}
            </div>
          </div>
        );
      })}

      {/* 预览：与笔记本/EPUB 排版一致 */}
      <div
        style={{
          marginTop: 6,
          padding: "14px 16px",
          background: "#FDFCFA",
          border: `1px solid ${LINE}`,
          fontSize: 12.5,
          lineHeight: 1.9,
          color: "#252A2B",
        }}
      >
        <div style={{ fontSize: 10, letterSpacing: ".24em", color: ACCENT, marginBottom: 8 }}>
          NOTES · 书摘 — 预览
        </div>
        <div
          style={{
            margin: "0.45em 0",
            textAlign: "justify",
            ...markerTextStyle(markers.quote, effectiveMarkerColor(markers, "quote")),
          }}
        >
          <MarkerIcon
            id={markers.quote}
            kind="quote"
            glyphChar={markers.quote === "glyph" ? effectiveGlyphChar(markers, "quote") : undefined}
            color={effectiveMarkerColor(markers, "quote")}
          />
          自由不是没有约束的状态，而是约束被公开论证、可以被修正的状态。
        </div>
        <div style={{ textAlign: "right", fontSize: 10, color: SOFT, letterSpacing: ".1em" }}>P.41</div>
        <div
          style={{
            background: "rgba(62,95,85,.06)",
            borderLeft: "3px solid rgba(62,95,85,.55)",
            padding: "7px 11px",
            margin: "9px 0 0",
            fontSize: 11.5,
            color: ACCENT,
            textAlign: "justify",
          }}
        >
          <MarkerIcon
            id={markers.thought}
            kind="thought"
            glyphChar={markers.thought === "glyph" ? effectiveGlyphChar(markers, "thought") : undefined}
            color={effectiveMarkerColor(markers, "thought")}
          />
          <span style={markerTextStyle(markers.thought, effectiveMarkerColor(markers, "thought"))}>
            这一句把自由从消极定义推向了认知维度，值得反复咀嚼。
          </span>
        </div>
      </div>
    </div>
  );
}
