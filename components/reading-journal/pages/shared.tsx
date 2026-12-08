import type { ReactNode } from "react";

/**
 * 手账页面共享视觉元素 —— 现代 Editorial × 手写笔记。
 * 中性色基底 + 克制强调色（墨绿），书评使用紫色文本；
 * 全部正文使用 Aa 漫语手写体（--font-hand，next/font/local 注册）。
 * 页面规格 520 × 720（接近 A4 竖版纸张比例）。
 */

export const PAGE_W = 520;
export const PAGE_H = 720;

/** 调色板：与全局 Editorial 规范一致 */
export const INK = "#252A2B"; // 主要文字
export const SOFT = "#858B8C"; // 次要文字
export const LINE = "#E8EAE8"; // 分割线
export const ACCENT = "#3E5F55"; // 强调色 · 克制的墨绿（按钮/选中/分割线等重点）
export const ACCENT_SOFT = "rgba(62, 95, 85, 0.08)"; // 强调色的极浅底（选中态背景）
export const PAGE_BG = "#FFFFFF"; // 内容纸张
export const SHELL_BG = "#F5F6F8"; // 应用壳层背景

/**
 * 手写字体（正文默认）。
 * --rj-body-font 由工具栏「字体」选择注入（切换手写体/系统字体），未设置时回退手写链。
 */
export const HAND = "var(--rj-body-font, var(--font-hand), var(--font-noto-sans-sc), sans-serif)";
/** 英文小标（眉标/页码的对比字体） */
export const SANS_EN = "var(--font-inter), sans-serif";

/**
 * 纸张页容器：所有页面组件的最外层，SimplePager 直接接管该节点。
 * 现代纸张：纯白纸面、书脊侧极轻的内阴影（装订暗示），无复古纹理。
 */
export function PaperPage({
  children,
  pageNumber,
  totalPages,
}: {
  children: ReactNode;
  pageNumber: number;
  totalPages: number;
}) {
  return (
    <div
      className="rj-page"
      style={{
        width: PAGE_W,
        height: PAGE_H,
        position: "relative",
        overflow: "hidden",
        background: PAGE_BG,
        color: INK,
        fontFamily: HAND,
        boxSizing: "border-box",
        boxShadow: "inset 2px 0 3px -2px rgba(37,42,43,.07)", // 靠书脊一侧的极轻内阴影
      }}
    >
      {children}
      <footer
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 24,
          textAlign: "center",
          fontSize: 10,
          letterSpacing: ".3em",
          color: SOFT,
          fontFamily: SANS_EN,
        }}
      >
        {pageNumber} / {totalPages}
      </footer>
    </div>
  );
}
