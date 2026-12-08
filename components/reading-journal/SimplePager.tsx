"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { PAGE_H, PAGE_W } from "./pages/shared";
import type { PagerController } from "./pager";

/** 滑动/覆盖翻页动画时长（毫秒） */
const DURATION = 450;
/** 翻书叶翻转时长（毫秒） */
const BOOK_DURATION = 680;
const EASING = "cubic-bezier(.32,0,.2,1)";
/** 触发拖拽翻页的死区（px） */
const DEAD_ZONE = 12;

/**
 * 统一翻页器（替代 page-flip）：
 * - book：3D 翻叶——旧右页绕书脊翻转落到左侧（正面=旧右页，背面=新左页），
 *   下层新右页随叶抬起逐渐露出；几何上等价于真实纸张翻页，无多页内容叠加问题；
 * - slide：新旧两个跨页同步平移（胶片式）；
 * - cover：新页从右侧滑入覆盖旧页（后退时旧页滑出揭示下层），带左缘投影；
 * 全部支持：按钮/键盘/点击翻页（右半→下一页，左半→上一页）、滑动/覆盖的拖拽跟手。
 * 窗口化渲染：仅挂载当前跨页与相邻跨页，长书不卡。
 */
export function SimplePager({
  pageEls,
  portrait,
  mode,
  onFlipEvent,
  onReady,
}: {
  pageEls: ReactNode[];
  /** 单页模式（移动端） */
  portrait: boolean;
  mode: "book" | "slide" | "cover";
  /** 翻页事件回调（data: 当前跨页首页的全局页索引，0 基） */
  onFlipEvent?: (pageIndex: number) => void;
  /** 初始化完成，交出翻页控制器 */
  onReady?: (controller: PagerController | null) => void;
}) {
  const spreadW = portrait ? PAGE_W : PAGE_W * 2;
  const spreadCount = portrait ? pageEls.length : Math.ceil(pageEls.length / 2);
  const spreadOf = useCallback((p: number) => (portrait ? p : Math.floor(p / 2)), [portrait]);
  const firstPageOf = useCallback((s: number) => (portrait ? s : s * 2), [portrait]);

  const [cur, setCur] = useState(0);
  /** 额外挂载的跨页（动画目标/拖拽邻页），动画结束或回弹后清空 */
  const [extra, setExtra] = useState<number | null>(null);
  /** 翻书模式的翻叶状态（决定叶子两面内容与初始角度） */
  const [bookAnim, setBookAnim] = useState<{ target: number; dir: 1 | -1 } | null>(null);
  const nodeRefs = useRef(new Map<number, HTMLDivElement>());
  const leafRef = useRef<HTMLDivElement | null>(null);
  const animatingRef = useRef(false);
  const curRef = useRef(0);
  curRef.current = cur;
  const onFlipRef = useRef(onFlipEvent);
  onFlipRef.current = onFlipEvent;

  /** 完成一次导航：清理挂载、切换当前跨页、上报翻页事件 */
  const finishNav = useCallback(
    (target: number) => {
      setExtra(null);
      setBookAnim(null);
      setCur(target);
      animatingRef.current = false;
      onFlipRef.current?.(firstPageOf(target));
    },
    [firstPageOf],
  );

  /** 隐藏/恢复某跨页的半边（0=左页 1=右页）：翻书动画中由叶子代替该半边内容 */
  const hideHalf = useCallback((spreadIdx: number, half: 0 | 1, hidden: boolean) => {
    const w = nodeRefs.current.get(spreadIdx);
    const page = w?.children[half] as HTMLElement | undefined;
    if (page) page.style.visibility = hidden ? "hidden" : "";
  }, []);

  /** 翻书：3D 翻叶动画。前进=旧右页绕书脊翻到左侧；后退=旧左页翻回右侧。 */
  const animateBook = useCallback(
    (target: number, dir: 1 | -1) => {
      animatingRef.current = true;
      setExtra(target);
      setBookAnim({ target, dir });
      // 双 rAF 确保叶子与目标跨页已挂载
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const leaf = leafRef.current;
          if (!leaf) {
            finishNav(target);
            return;
          }
          // 目标跨页就位到当前位（平时停在 ±100% 屏幕外），作为翻叶的下层
          const inc = nodeRefs.current.get(target);
          if (inc) inc.style.transform = "translateX(0)";
          // 被叶子替代的半边先隐藏（叶子该面内容与其完全一致，无缝衔接）
          hideHalf(curRef.current, dir === 1 ? 1 : 0, true);
          const anim = leaf.animate(
            [
              { transform: dir === 1 ? "rotateY(0deg)" : "rotateY(-180deg)" },
              { transform: dir === 1 ? "rotateY(-180deg)" : "rotateY(0deg)" },
            ],
            { duration: BOOK_DURATION, easing: EASING, fill: "forwards" },
          );
          anim.finished
            .then(() => {
              // 先藏叶子再取消，避免闪回初始角度的旧内容
              leaf.style.visibility = "hidden";
              anim.cancel();
              finishNav(target);
            })
            .catch(() => finishNav(target));
        }),
      );
    },
    [finishNav, hideHalf],
  );

  /** 滑动/覆盖：平移动画。fromOut/fromIn 为拖拽中途的起始位移（可选） */
  const animateShift = useCallback(
    (target: number, fromOut?: string, fromIn?: string) => {
      const from = curRef.current;
      const dir: 1 | -1 = target > from ? 1 : -1;
      animatingRef.current = true;
      setExtra(target);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const out = nodeRefs.current.get(from);
          const inc = nodeRefs.current.get(target);
          const anims: Animation[] = [];
          if (mode === "slide") {
            if (out)
              anims.push(
                out.animate(
                  [
                    { transform: fromOut ?? "translateX(0)" },
                    { transform: dir === 1 ? "translateX(-100%)" : "translateX(100%)" },
                  ],
                  { duration: DURATION, easing: EASING, fill: "forwards" },
                ),
              );
            if (inc)
              anims.push(
                inc.animate(
                  [
                    { transform: fromIn ?? (dir === 1 ? "translateX(100%)" : "translateX(-100%)") },
                    { transform: "translateX(0)" },
                  ],
                  { duration: DURATION, easing: EASING, fill: "forwards" },
                ),
              );
          } else if (dir === 1) {
            // 覆盖前进：新页从右滑入覆盖旧页（z 在上）
            if (inc) {
              inc.style.zIndex = "3";
              anims.push(
                inc.animate(
                  [{ transform: fromIn ?? "translateX(100%)" }, { transform: "translateX(0)" }],
                  { duration: DURATION, easing: EASING, fill: "forwards" },
                ),
              );
            }
          } else {
            // 覆盖后退：下层页立刻就位（被上层盖住），旧页向右滑出揭示
            if (inc) inc.style.transform = "translateX(0)";
            if (out) {
              out.style.zIndex = "3";
              anims.push(
                out.animate(
                  [{ transform: fromOut ?? "translateX(0)" }, { transform: "translateX(100%)" }],
                  { duration: DURATION, easing: EASING, fill: "forwards" },
                ),
              );
            }
          }
          Promise.allSettled(anims.map((a) => a.finished)).then(() => {
            anims.forEach((a) => a.cancel());
            // React 重渲染前先手动归位，避免新旧跨页同时处于 translateX(0) 的闪帧
            const old = nodeRefs.current.get(from);
            if (old) {
              old.style.zIndex = "";
              old.style.transform = from < target ? "translateX(-100%)" : "translateX(100%)";
            }
            if (inc) inc.style.zIndex = "";
            finishNav(target);
          });
        }),
      );
    },
    [mode, finishNav],
  );

  /** 动画式翻到 target 跨页 */
  const animateTo = useCallback(
    (target: number, fromOut?: string, fromIn?: string) => {
      const from = curRef.current;
      if (animatingRef.current || target === from || target < 0 || target >= spreadCount) return;
      if (mode === "book") {
        animateBook(target, target > from ? 1 : -1);
      } else {
        animateShift(target, fromOut, fromIn);
      }
    },
    [mode, spreadCount, animateBook, animateShift],
  );

  // ── 指针拖拽 / 点击 ──
  const dragRef = useRef<{
    id: number;
    startX: number;
    startT: number;
    /** 0=未定方向；1=向左拖（前进）；-1=向右拖（后退） */
    dir: 0 | 1 | -1;
    neighbor: number | null;
  } | null>(null);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if (animatingRef.current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragRef.current = {
      id: e.pointerId,
      startX: e.clientX,
      startT: e.timeStamp,
      dir: 0,
      neighbor: null,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* 忽略 */
    }
  }, []);

  /** 点击翻页：右半 → 下一页，左半 → 上一页；点在链接上不翻页 */
  const clickNav = useCallback(
    (e: React.PointerEvent) => {
      if (animatingRef.current) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest?.("a")) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const target = e.clientX - rect.left > rect.width / 2 ? curRef.current + 1 : curRef.current - 1;
      animateTo(target);
    },
    [animateTo],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      // 翻书模式不做跟手拖拽，方向在松手时判定
      if (mode === "book") return;
      const d = dragRef.current;
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.startX;
      if (d.dir === 0) {
        if (Math.abs(dx) < DEAD_ZONE) return;
        const wantDir: 1 | -1 = dx < 0 ? 1 : -1;
        const neighbor = wantDir === 1 ? curRef.current + 1 : curRef.current - 1;
        if (neighbor < 0 || neighbor >= spreadCount) return; // 边界：不响应拖拽
        d.dir = wantDir;
        d.neighbor = neighbor;
        setExtra(neighbor);
      }
      if (d.neighbor == null) return;
      const dist = Math.min(Math.abs(dx), spreadW);
      const out = nodeRefs.current.get(curRef.current);
      const inc = nodeRefs.current.get(d.neighbor);
      if (d.dir === 1) {
        // 向左拖 → 前进
        if (mode === "slide") {
          if (out) out.style.transform = `translateX(${-dist}px)`;
          if (inc) inc.style.transform = `translateX(${spreadW - dist}px)`;
        } else {
          if (inc) {
            inc.style.zIndex = "3";
            inc.style.transform = `translateX(${spreadW - dist}px)`;
          }
        }
      } else {
        // 向右拖 → 后退
        if (mode === "slide") {
          if (out) out.style.transform = `translateX(${dist}px)`;
          if (inc) inc.style.transform = `translateX(${dist - spreadW}px)`;
        } else {
          if (inc) inc.style.transform = "translateX(0)";
          if (out) {
            out.style.zIndex = "3";
            out.style.transform = `translateX(${dist}px)`;
          }
        }
      }
    },
    [mode, spreadCount, spreadW],
  );

  const onPointerUp = useCallback(
    (e: React.PointerEvent) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.id) return;
      dragRef.current = null;
      const dx = e.clientX - d.startX;
      const moved = Math.abs(dx) >= DEAD_ZONE;

      // ── 翻书模式：拖拽方向判定翻页；未拖动则按点击半区翻页 ──
      if (mode === "book") {
        if (animatingRef.current) return;
        if (moved) {
          const dir = dx < 0 ? 1 : -1;
          animateTo(dir === 1 ? curRef.current + 1 : curRef.current - 1);
        } else {
          clickNav(e);
        }
        return;
      }

      // ── 滑动/覆盖：未拖动 → 点击翻页 ──
      if (d.dir === 0) {
        clickNav(e);
        return;
      }
      if (d.neighbor == null) return;

      const vel = Math.abs(dx) / Math.max(1, e.timeStamp - d.startT); // px/ms
      const commit = Math.abs(dx) > spreadW * 0.3 || (Math.abs(dx) > 40 && vel > 0.4);
      const dist = Math.min(Math.abs(dx), spreadW);
      const dir = d.dir;
      const neighbor = d.neighbor;
      const out = nodeRefs.current.get(curRef.current);
      const inc = nodeRefs.current.get(neighbor);
      // 拖拽中途的实际位移（作为动画起点，保证松手无跳变）
      const outNow =
        mode === "slide" || dir === -1 ? `translateX(${dir === 1 ? -dist : dist}px)` : "translateX(0)";
      const incNow =
        dir === 1
          ? `translateX(${spreadW - dist}px)`
          : mode === "slide"
            ? `translateX(${dist - spreadW}px)`
            : "translateX(0)";
      const remain = Math.max(0.25, 1 - dist / spreadW);
      const dur = Math.round(DURATION * remain);

      if (commit) {
        animatingRef.current = true;
        const anims: Animation[] = [];
        const finish = () => {
          anims.forEach((a) => a.cancel());
          finishNav(neighbor);
        };
        if (mode === "slide") {
          if (out)
            anims.push(
              out.animate(
                [
                  { transform: outNow },
                  { transform: dir === 1 ? "translateX(-100%)" : "translateX(100%)" },
                ],
                { duration: dur, easing: EASING, fill: "forwards" },
              ),
            );
          if (inc)
            anims.push(
              inc.animate([{ transform: incNow }, { transform: "translateX(0)" }], {
                duration: dur,
                easing: EASING,
                fill: "forwards",
              }),
            );
        } else if (dir === 1) {
          if (inc)
            anims.push(
              inc.animate([{ transform: incNow }, { transform: "translateX(0)" }], {
                duration: dur,
                easing: EASING,
                fill: "forwards",
              }),
            );
        } else {
          if (out)
            anims.push(
              out.animate([{ transform: outNow }, { transform: "translateX(100%)" }], {
                duration: dur,
                easing: EASING,
                fill: "forwards",
              }),
            );
        }
        Promise.allSettled(anims.map((a) => a.finished)).then(finish);
      } else {
        // 回弹：从当前位置动画归位，随后交还 React 内联样式
        animatingRef.current = true;
        const anims: Animation[] = [];
        const baseOut = mode === "slide" || dir === -1 ? "translateX(0)" : null;
        const baseInc =
          mode === "slide" || dir === 1
            ? dir === 1
              ? "translateX(100%)"
              : "translateX(-100%)"
            : "translateX(0)";
        if (out && baseOut)
          anims.push(
            out.animate([{ transform: outNow }, { transform: baseOut }], {
              duration: dur,
              easing: EASING,
              fill: "forwards",
            }),
          );
        if (inc && baseInc)
          anims.push(
            inc.animate([{ transform: incNow }, { transform: baseInc }], {
              duration: dur,
              easing: EASING,
              fill: "forwards",
            }),
          );
        Promise.allSettled(anims.map((a) => a.finished)).then(() => {
          anims.forEach((a) => a.cancel());
          if (out) out.style.zIndex = "";
          if (inc) inc.style.zIndex = "";
          setExtra(null);
          animatingRef.current = false;
        });
      }
    },
    [mode, spreadW, finishNav, animateTo, clickNav],
  );

  // ── 控制器交接 ──
  useEffect(() => {
    const ctrl: PagerController = {
      flipNext: () => animateTo(curRef.current + 1),
      flipPrev: () => animateTo(curRef.current - 1),
      turnToPage: (pageIdx: number) => {
        const t = Math.min(Math.max(0, spreadOf(pageIdx)), spreadCount - 1);
        if (t === curRef.current) return;
        animatingRef.current = false;
        setExtra(null);
        setBookAnim(null);
        setCur(t);
        onFlipRef.current?.(firstPageOf(t));
      },
    };
    onReady?.(ctrl);
    return () => onReady?.(null);
    // 仅挂载时交接一次；页面结构由父级 key 重建
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 窗口化挂载：当前跨页 + 相邻 + 动画目标
  const mounted = useMemo(() => {
    const s = new Set<number>([cur - 1, cur, cur + 1]);
    if (extra != null) s.add(extra);
    return [...s].filter((i) => i >= 0 && i < spreadCount).sort((a, b) => a - b);
  }, [cur, extra, spreadCount]);

  /** 翻叶的两面内容：前进 正面=旧右页/背面=新左页；后退 正面=新右页/背面=旧左页 */
  const leafFaces = useMemo(() => {
    if (!bookAnim) return null;
    const { target, dir } = bookAnim;
    return dir === 1
      ? { front: pageEls[cur * 2 + 1], back: pageEls[target * 2] }
      : { front: pageEls[target * 2 + 1], back: pageEls[cur * 2] };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookAnim, cur, pageEls]);

  return (
    <div
      style={{
        width: spreadW,
        height: PAGE_H,
        position: "relative",
        overflow: "hidden",
        touchAction: "pan-y",
        userSelect: "none",
        WebkitUserSelect: "none",
        cursor: mode === "book" ? "auto" : "grab",
        perspective: "2400px",
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {mounted.map((i) => (
        <div
          key={i}
          ref={(n) => {
            if (n) nodeRefs.current.set(i, n);
            else nodeRefs.current.delete(i);
          }}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: spreadW,
            height: PAGE_H,
            display: "flex",
            transform: i === cur ? "translateX(0)" : i < cur ? "translateX(-100%)" : "translateX(100%)",
            zIndex: i === cur ? 2 : 1,
            willChange: "transform",
          }}
        >
          {portrait ? pageEls[i] : (
            <>
              {pageEls[i * 2]}
              {pageEls[i * 2 + 1]}
            </>
          )}
          {/* 覆盖模式：上层页左缘投影，强化「滑入覆盖」的纸页立体感 */}
          {mode === "cover" && (
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: 0,
                width: 36,
                pointerEvents: "none",
                background: "linear-gradient(to right, rgba(37,42,43,.14), rgba(37,42,43,0))",
              }}
            />
          )}
        </div>
      ))}

      {/* 翻书模式的 3D 翻叶：正面（未翻时朝上）+ 背面（落地后朝上），各带书脊侧投影 */}
      {bookAnim && leafFaces && (
        <div
          ref={leafRef}
          style={{
            position: "absolute",
            top: 0,
            left: portrait ? 0 : PAGE_W,
            width: PAGE_W,
            height: PAGE_H,
            transformOrigin: "left center",
            transformStyle: "preserve-3d",
            transform: bookAnim.dir === 1 ? "rotateY(0deg)" : "rotateY(-180deg)",
            zIndex: 10,
            willChange: "transform",
          }}
        >
          <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", overflow: "hidden" }}>
            {leafFaces.front}
            <div
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                background: "linear-gradient(to right, rgba(37,42,43,.12), rgba(37,42,43,0) 26%)",
              }}
            />
          </div>
          <div
            style={{
              position: "absolute",
              inset: 0,
              backfaceVisibility: "hidden",
              overflow: "hidden",
              transform: "rotateY(180deg)",
            }}
          >
            {leafFaces.back}
            <div
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                background: "linear-gradient(to left, rgba(37,42,43,.12), rgba(37,42,43,0) 26%)",
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
