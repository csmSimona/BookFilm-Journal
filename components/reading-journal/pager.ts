/**
 * 翻页器通用控制接口：自研 SimplePager 统一实现三种翻页效果（book/slide/cover），
 * ReadingJournalApp 以此驱动翻页与定位。
 */
export interface PagerController {
  flipNext(): void;
  flipPrev(): void;
  /** 瞬间定位到全局页索引（0 基，无动画），与 page-flip 的 turnToPage 对齐 */
  turnToPage(pageIndex: number): void;
}

/** 翻页效果模式：翻书 / 左右滑动 / 覆盖 */
export type FlipMode = "book" | "slide" | "cover";

export const FLIP_MODE_LABEL: Record<FlipMode, string> = {
  book: "翻书",
  slide: "滑动",
  cover: "覆盖",
};
