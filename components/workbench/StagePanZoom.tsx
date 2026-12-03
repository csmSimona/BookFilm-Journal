"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { cn } from "@/lib/utils";

const MIN_SCALE = 0.16;
const MAX_SCALE = 4;

/**
 * 海报预览舞台的缩放/平移交互：
 * 滚轮缩放、按住拖动、适应窗口、100% 实际大小。
 * 未手动操作前跟随容器尺寸自适应；一旦手动缩放/拖动即脱离自适应。
 */
export function useStagePanZoom(posterW: number, posterH: number) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(0.4);
  const [scale, setScale] = useState(0.4);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const autoFitRef = useRef(true);
  const dragState = useRef<{
    startX: number;
    startY: number;
    baseX: number;
    baseY: number;
  } | null>(null);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const compute = () => {
      const isMobile = window.innerWidth < 640;
      const pad = isMobile ? 34 : 76;
      const w = el.clientWidth - pad;
      const h = el.clientHeight - pad;
      const next = Math.max(MIN_SCALE, Math.min(w / posterW, h / posterH));
      setFitScale(next);
      if (autoFitRef.current) {
        setScale(next);
        setOffset({ x: 0, y: 0 });
      }
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [posterW, posterH]);

  const zoomBy = useCallback((factor: number) => {
    autoFitRef.current = false;
    setScale((s) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s * factor)));
  }, []);

  const fit = useCallback(() => {
    autoFitRef.current = true;
    setScale(fitScale);
    setOffset({ x: 0, y: 0 });
  }, [fitScale]);

  const actualSize = useCallback(() => {
    autoFitRef.current = false;
    setScale(1);
  }, []);

  // 原生 wheel 监听：preventDefault 需要非 passive 监听器。
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      // 悬浮面板（如主题配色）内部滚动：不缩放海报，交给面板自身滚动
      if ((e.target as HTMLElement | null)?.closest?.("[data-wheel-scroll]")) return;
      e.preventDefault();
      autoFitRef.current = false;
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      setScale((s) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s * factor)));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button, a, input, select, textarea")) return;
    dragState.current = {
      startX: e.clientX,
      startY: e.clientY,
      baseX: offset.x,
      baseY: offset.y,
    };
    autoFitRef.current = false;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragState.current;
    if (!d) return;
    setOffset({
      x: d.baseX + (e.clientX - d.startX),
      y: d.baseY + (e.clientY - d.startY),
    });
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragState.current) return;
    dragState.current = null;
    setDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // pointer 已释放时忽略
    }
  };

  return {
    stageRef,
    scale,
    offset,
    dragging,
    zoomBy,
    fit,
    actualSize,
    dragHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
    },
  };
}

/** 预览舞台右下角的缩放控制条。 */
export function StageZoomControls({
  scale,
  onZoomIn,
  onZoomOut,
  onFit,
  onActual,
}: {
  scale: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onActual: () => void;
}) {
  const btn =
    "flex h-[22px] min-w-[22px] items-center justify-center px-1 text-[11px] leading-none text-[#5B5548] transition-colors hover:bg-[#E7E0D2] hover:text-[#252525]";
  return (
    <div className="absolute bottom-3 right-3 z-20 flex items-center gap-0.5 border border-[#D8D1C2] bg-[#F5F3EE]/95 px-1 py-0.5 shadow-[0_4px_14px_-8px_rgba(37,37,37,0.4)]">
      <button type="button" className={btn} onClick={onZoomOut} title="缩小">
        −
      </button>
      <span className="w-[40px] text-center text-[9px] tabular-nums tracking-[0.04em] text-[#252525]">
        {Math.round(scale * 100)}%
      </span>
      <button type="button" className={btn} onClick={onZoomIn} title="放大">
        +
      </button>
      <span className="mx-1 h-3 w-px bg-[#DDD7CB]" />
      <button
        type="button"
        className={cn(btn, "text-[9px] tracking-[0.08em]")}
        onClick={onFit}
        title="适应窗口（居中显示完整海报）"
      >
        适应
      </button>
      <button
        type="button"
        className={cn(btn, "text-[9px] tracking-[0.06em]")}
        onClick={onActual}
        title="100% 实际像素，可拖动查看细节"
      >
        100%
      </button>
    </div>
  );
}
