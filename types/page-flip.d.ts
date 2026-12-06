/**
 * page-flip（StPageFlip 2.0.7）本地类型声明。
 * 官方包未携带 .d.ts，这里按实际用到的 API 面声明。
 */
declare module "page-flip" {
  export interface PageFlipSettings {
    width: number;
    height: number;
    size?: "fixed" | "stretch";
    minWidth?: number;
    maxWidth?: number;
    minHeight?: number;
    maxHeight?: number;
    /** 移动端单页模式 */
    usePortrait?: boolean;
    startZIndex?: number;
    maxLoadedPages?: number;
    drawShadow?: boolean;
    /** 翻页动画时长 ms */
    flippingTime?: number;
    swipeDistance?: number;
    clickEventForward?: boolean;
    useMouseEvents?: boolean;
    showCover?: boolean;
    mobileScrollSupport?: boolean;
  }

  /** flip/changeState 等事件的载荷 */
  export interface PageFlipEvent {
    data: number;
    object?: unknown;
  }

  export class PageFlip {
    constructor(inBlock: HTMLElement, setting: PageFlipSettings);
    /** 以容器内匹配的元素集合作为页面初始化 */
    loadFromHTML(items: NodeListOf<HTMLElement>): void;
    on(event: string, callback: (e: PageFlipEvent) => void): void;
    off(event: string, callback?: (e: PageFlipEvent) => void): void;
    flipNext(corner?: string): void;
    flipPrev(corner?: string): void;
    /** 跳转到指定页（0 基索引） */
    turnToPage(pageNum: number): void;
    /** 带翻页动画跳转 */
    flip(pageNum: number, corner?: string): void;
    getCurrentPageIndex(): number;
    getPageCount(): number;
    destroy(): void;
  }
}
