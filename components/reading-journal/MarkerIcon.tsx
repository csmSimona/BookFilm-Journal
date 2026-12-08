"use client";

import type { CSSProperties } from "react";
import { hexToRgba, markerChar, markerDef, type MarkerId } from "@/lib/reading-journal/markers";
import { ACCENT } from "./pages/shared";

/**
 * 网页端「书摘/想法」标识渲染（阅读手账笔记本页面、配置面板预览共用）。
 * 样式与 EPUB 导出 markerCss 保持视觉一致（badge 描边/实底徽标、dot 小几何符号）。
 * color 传入用户自选标识色（缺省手账墨绿，与导出 effectiveMarkerColor 同源）。
 */
export function markerIconStyle(
  id: MarkerId,
  kind: "quote" | "thought",
  color: string = ACCENT,
): CSSProperties {
  // 书摘位置整体大一档（与 EPUB 导出 markerCss 同步），想法位置保持原尺寸
  const isQuote = kind === "quote";
  if (id === "emoji") return { fontSize: isQuote ? "1.15em" : "0.95em", marginRight: "0.35em" };
  if (id === "badge") {
    return isQuote
      ? {
          display: "inline-block",
          fontSize: "0.88em",
          color,
          border: `1px solid ${hexToRgba(color, 0.55)}`,
          borderRadius: 2,
          padding: "0 5px",
          marginRight: "0.45em",
          letterSpacing: "0.12em",
        }
      : {
          display: "inline-block",
          fontSize: "0.72em",
          color: "#FFFFFF",
          background: hexToRgba(color, 0.85),
          borderRadius: 2,
          padding: "0 4px",
          marginRight: "0.45em",
          letterSpacing: "0.12em",
        };
  }
  if (id === "glyph") {
    return {
      fontSize: isQuote ? "1.15em" : "0.95em",
      color,
      fontWeight: 600,
      marginRight: "0.3em",
    };
  }
  if (id === "dot") {
    return {
      fontSize: isQuote ? "0.78em" : "0.62em",
      color,
      marginRight: "0.45em",
      verticalAlign: isQuote ? "0.12em" : "0.15em",
    };
  }
  return {};
}

/**
 * 样式类标识（斜体/加粗/荧光底色）：不加符号，直接应用于正文文本。
 * color 为标识色（斜体/加粗染文字色，荧光底色由标识色派生背景）。
 * 与 EPUB 导出 markerCss 的样式类分支保持一致。
 */
export function markerTextStyle(id: MarkerId, color: string = ACCENT): CSSProperties {
  if (id === "italic") return { fontStyle: "italic", color };
  if (id === "bold") return { fontWeight: 600, color };
  if (id === "highlight")
    return { background: hexToRgba(color, 0.22), borderRadius: 2, boxDecorationBreak: "clone" };
  return {};
}

/** 前置符号标识 span；样式类与 none 不渲染符号。经典符号方案可传 glyphChar 覆盖注册表默认字符 */
export function MarkerIcon({
  id,
  kind,
  glyphChar,
  color,
}: {
  id: MarkerId;
  kind: "quote" | "thought";
  /** 经典符号方案的自选符号（缺省用注册表默认） */
  glyphChar?: string;
  /** 自选标识色（缺省墨绿） */
  color?: string;
}) {
  const def = markerDef(id);
  if (def.mode === "style" || id === "none") return null;
  const char = id === "glyph" && glyphChar?.trim() ? glyphChar.trim() : markerChar(def, kind);
  return <span style={markerIconStyle(id, kind, color)}>{char}</span>;
}
