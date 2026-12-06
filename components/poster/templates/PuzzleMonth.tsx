import { flattenWorks, MONTH_EN } from "@/lib/types";
import type { JournalDesign, JournalDoc, Palette, PeriodInfo } from "@/lib/types";
import { CN_SANS, SANS } from "../shared";

interface Props {
  doc: JournalDoc;
  design: JournalDesign;
  palette: Palette;
  period: PeriodInfo;
}

type Grid = { rows: number; columns: number };

const CANVAS = { x: 101, y: 352, width: 1040, height: 962 };
const TAB_RATIO = 0.26;

/**
 * 共享边矩阵：同一条内部边只生成一次，两侧拼图块复用同一条曲线，
 * 因此凸起与凹槽天然严丝合缝，不会出现"差一点对不上"的空隙。
 * 外圈四条边固定为 0（直线），保证整块拼图外轮廓是整齐的矩形。
 */
function makeEdges(rows: number, columns: number) {
  const horizontal = Array.from({ length: rows + 1 }, (_, r) =>
    Array.from({ length: columns }, (_, c) => (r === 0 || r === rows ? 0 : (r * 17 + c * 11) % 2 ? 1 : -1)),
  );
  const vertical = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: columns + 1 }, (_, c) => (c === 0 || c === columns ? 0 : (r * 13 + c * 19) % 2 ? 1 : -1)),
  );
  return { horizontal, vertical };
}

function gridFor(count: number, layout: JournalDesign["layout"]): Grid {
  const forced = /^([3-5])x([3-5])$/.exec(layout);
  if (forced && Number(forced[1]) * Number(forced[2]) === count) {
    return { rows: Number(forced[1]), columns: Number(forced[2]) };
  }
  if (count <= 4) return { rows: 2, columns: 2 };
  if (count <= 6) return { rows: 2, columns: 3 };
  if (count <= 9) return { rows: 3, columns: 3 };
  if (count <= 12) return { rows: 3, columns: 4 };
  if (count <= 16) return { rows: 4, columns: 4 };
  if (count <= 20) return { rows: 4, columns: 5 };
  return { rows: 5, columns: 5 };
}

const n = (v: number) => Math.round(v * 100) / 100;

/** 确定性伪随机（0-1）：同一拼片每次渲染结果一致，避免预览/导出抖动。 */
function jitter(seed: number) {
  return ((Math.abs(seed) * 9301 + 49297) % 233280) / 233280;
}

/**
 * 一条水平边（可正反向遍历）：中段是"细脖子 + 圆头"的拼图凸起。
 * 三段贝塞尔：竖直颈部上行 → 半圆头部（头宽 > 颈宽，形成明显脖子）→ 竖直颈部下行。
 * 凸起结束后回到边线并走到终点，否则后续边会斜切过去形成空隙。
 */
function hSeg(x0: number, y: number, len: number, s: number, tab: number) {
  const x1 = x0 + len;
  if (!s) return ` L ${n(x1)} ${n(y)}`;
  const dir = len >= 0 ? 1 : -1;
  const cx = x0 + len / 2;
  const neck = tab * 0.3; // 颈半宽：决定脖子粗细
  const head = tab * 0.55; // 头半径：明显大于颈，才有"圆头细脖子"
  const X = (v: number) => n(cx + dir * v);
  const Y = (v: number) => n(y + s * v);
  return (
    ` L ${X(-neck)} ${Y(0)}` +
    ` C ${X(-neck)} ${Y(tab * 0.25)}, ${X(-head)} ${Y(tab * 0.3)}, ${X(-head)} ${Y(tab * 0.62)}` +
    ` C ${X(-head)} ${Y(tab * 0.98)}, ${X(head)} ${Y(tab * 0.98)}, ${X(head)} ${Y(tab * 0.62)}` +
    ` C ${X(head)} ${Y(tab * 0.3)}, ${X(neck)} ${Y(tab * 0.25)}, ${X(neck)} ${Y(0)}` +
    ` L ${n(x1)} ${n(y)}`
  );
}

/** 竖直边，凸起方向为 +x（s=1）或 -x（s=-1），造型与水平边一致。 */
function vSeg(x: number, y0: number, len: number, s: number, tab: number) {
  const y1 = y0 + len;
  if (!s) return ` L ${n(x)} ${n(y1)}`;
  const dir = len >= 0 ? 1 : -1;
  const cy = y0 + len / 2;
  const neck = tab * 0.3;
  const head = tab * 0.55;
  const X = (v: number) => n(x + s * v);
  const Y = (v: number) => n(cy + dir * v);
  return (
    ` L ${X(0)} ${Y(-neck)}` +
    ` C ${X(tab * 0.25)} ${Y(-neck)}, ${X(tab * 0.3)} ${Y(-head)}, ${X(tab * 0.62)} ${Y(-head)}` +
    ` C ${X(tab * 0.98)} ${Y(-head)}, ${X(tab * 0.98)} ${Y(head)}, ${X(tab * 0.62)} ${Y(head)}` +
    ` C ${X(tab * 0.3)} ${Y(head)}, ${X(tab * 0.25)} ${Y(neck)}, ${X(0)} ${Y(neck)}` +
    ` L ${n(x)} ${n(y1)}`
  );
}

function piecePath(row: number, column: number, grid: Grid, edges: ReturnType<typeof makeEdges>) {
  const cellW = CANVAS.width / grid.columns;
  const cellH = CANVAS.height / grid.rows;
  const x = CANVAS.x + column * cellW;
  const y = CANVAS.y + row * cellH;
  const tab = Math.min(cellW, cellH) * TAB_RATIO;
  return [
    `M ${n(x)} ${n(y)}`,
    hSeg(x, y, cellW, edges.horizontal[row][column], tab),
    vSeg(x + cellW, y, cellH, edges.vertical[row][column + 1], tab),
    hSeg(x + cellW, y + cellH, -cellW, edges.horizontal[row + 1][column], tab),
    vSeg(x, y + cellH, -cellH, edges.vertical[row][column], tab),
    " Z",
  ].join("");
}

/** 内部接缝只画一次，避免共享边界被重复描边而发黑；两侧都有拼片的边才画。 */
function seamPaths(grid: Grid, edges: ReturnType<typeof makeEdges>, filled: number) {
  const cellW = CANVAS.width / grid.columns;
  const cellH = CANVAS.height / grid.rows;
  const tab = Math.min(cellW, cellH) * TAB_RATIO;
  const list: string[] = [];
  for (let r = 1; r < grid.rows; r++) {
    for (let c = 0; c < grid.columns; c++) {
      // 水平边连接 (r-1,c) 与 (r,c)，任一侧为空则不画
      if ((r - 1) * grid.columns + c >= filled || r * grid.columns + c >= filled) continue;
      const x = CANVAS.x + c * cellW;
      const y = CANVAS.y + r * cellH;
      list.push(`M ${n(x)} ${n(y)}${hSeg(x, y, cellW, edges.horizontal[r][c], tab)}`);
    }
  }
  for (let r = 0; r < grid.rows; r++) {
    for (let c = 1; c < grid.columns; c++) {
      // 竖直边连接 (r,c-1) 与 (r,c)
      if (r * grid.columns + c - 1 >= filled || r * grid.columns + c >= filled) continue;
      const x = CANVAS.x + c * cellW;
      const y = CANVAS.y + r * cellH;
      list.push(`M ${n(x)} ${n(y)}${vSeg(x, y, cellH, edges.vertical[r][c], tab)}`);
    }
  }
  return list;
}

export function PuzzleMonth({ doc, design, palette: p, period }: Props) {
  const works = flattenWorks(doc).slice(0, 25);
  const grid = gridFor(Math.max(works.length, 1), design.layout);
  const edges = makeEdges(grid.rows, grid.columns);
  const cellW = CANVAS.width / grid.columns;
  const cellH = CANVAS.height / grid.rows;
  const tab = Math.min(cellW, cellH) * TAB_RATIO;
  const total = works.length;
  const month = period.isAggregate ? period.en : MONTH_EN[Math.max(0, doc.month - 1)];
  const count = grid.rows * grid.columns;
  const filled = Math.min(works.length, count);
  const isFull = filled === count;
  const paths = Array.from({ length: count }, (_, i) =>
    piecePath(Math.floor(i / grid.columns), i % grid.columns, grid, edges),
  );
  const seams = seamPaths(grid, edges, filled);
  const pad = tab * 1.15;
  // 散落拼图：每片带确定性随机偏移与旋转，拼片悬浮散落，不与相邻片严丝合缝
  const scatter = design.layout === "puzzle-scatter";

  // 散落参数：棋盘式交错给出自然的初始散布，再经下方松弛迭代消除任何潜在重叠
  const scatterT: { dx: number; dy: number; rot: number; s: number }[] = [];
  if (scatter) {
    for (let i = 0; i < filled; i++) {
      const row = Math.floor(i / grid.columns);
      const col = i % grid.columns;
      const sign = (row + col) % 2 === 0 ? 1 : -1;
      scatterT.push({
        dx: sign * (0.12 + jitter(i * 3 + 1) * 0.14) * cellW,
        dy: -sign * (0.1 + jitter(i * 5 + 2) * 0.12) * cellH,
        rot: n(-sign * (jitter(i * 7 + 3) * 40 - 20)),
        s: 0.74 + jitter(i * 13 + 7) * 0.12,
      });
    }
  }
  if (scatter && filled > 1) {
    const baseX = (i: number) => CANVAS.x + (i % grid.columns) * cellW + cellW / 2 + scatterT[i].dx;
    const baseY = (i: number) => CANVAS.y + Math.floor(i / grid.columns) * cellH + cellH / 2 + scatterT[i].dy;
    // 旋转后拼片的轴对齐包围盒半宽/半高：AABB 不相交 ⇒ 拼片形状必不重叠
    //（拼片 ⊆ 自身格矩形+凸起的外扩矩形，矩形随拼片一起旋转）。
    // 比「外接圆分离」保守性低得多，拼片可以排得更近、显得更大
    const halfExt = (i: number, s: number) => {
      const row = Math.floor(i / grid.columns);
      const col = i % grid.columns;
      const w =
        (cellW +
          (edges.vertical[row][col] === -1 ? tab * 0.98 : 0) +
          (edges.vertical[row][col + 1] === 1 ? tab * 0.98 : 0)) * s;
      const h =
        (cellH +
          (edges.horizontal[row][col] === -1 ? tab * 0.98 : 0) +
          (edges.horizontal[row + 1][col] === 1 ? tab * 0.98 : 0)) * s;
      const th = (Math.abs(scatterT[i].rot) * Math.PI) / 180;
      return { hx: (w * Math.cos(th) + h * Math.sin(th)) / 2, hy: (w * Math.sin(th) + h * Math.cos(th)) / 2 };
    };
    // 允许略微越出拼图画板，但不得侵入页眉文字（y<296）与页脚（y>1428）
    const MIN_X = CANVAS.x - 48, MAX_X = CANVAS.x + CANVAS.width + 48;
    const MIN_Y = 296, MAX_Y = 1428;
    const GAP = 5;
    let shrink = 1;
    let px: number[] = [];
    let py: number[] = [];
    for (let attempt = 0; attempt < 8; attempt++) {
      px = scatterT.map((_, i) => baseX(i));
      py = scatterT.map((_, i) => baseY(i));
      const ext = scatterT.map((t, i) => halfExt(i, t.s * shrink));
      let moved = false;
      for (let iter = 0; iter < 120; iter++) {
        moved = false;
        for (let a = 0; a < filled; a++) {
          for (let b = a + 1; b < filled; b++) {
            const ddx = px[b] - px[a];
            const ddy = py[b] - py[a];
            const needX = ext[a].hx + ext[b].hx + GAP;
            const needY = ext[a].hy + ext[b].hy + GAP;
            const penX = needX - Math.abs(ddx);
            const penY = needY - Math.abs(ddy);
            if (penX <= 0 || penY <= 0) continue;
            moved = true;
            // 沿穿透量较小的轴推开（AABB 最小穿透轴分离），推过量含 GAP 保证留白
            if (penX < penY) {
              const push = ((penX + GAP) / 2) * (ddx >= 0 ? 1 : -1);
              px[a] -= push; px[b] += push;
            } else {
              const push = ((penY + GAP) / 2) * (ddy >= 0 ? 1 : -1);
              py[a] -= push; py[b] += push;
            }
          }
        }
        for (let i = 0; i < filled; i++) {
          px[i] = Math.min(Math.max(px[i], MIN_X + ext[i].hx), MAX_X - ext[i].hx);
          py[i] = Math.min(Math.max(py[i], MIN_Y + ext[i].hy), MAX_Y - ext[i].hy);
        }
        if (!moved) break;
      }
      if (!moved) break;
      shrink *= 0.94; // 画板空间不足时整体缩小一档重试
    }
    for (let i = 0; i < filled; i++) {
      scatterT[i].s = n(scatterT[i].s * shrink);
      scatterT[i].dx = n(px[i] - (CANVAS.x + (i % grid.columns) * cellW + cellW / 2));
      scatterT[i].dy = n(py[i] - (CANVAS.y + Math.floor(i / grid.columns) * cellH + cellH / 2));
    }
  }

  return (
    <div
      style={{
        width: 1242,
        height: 1660,
        overflow: "hidden",
        position: "relative",
        background: p.background,
        color: p.ink,
        fontFamily: CN_SANS,
      }}
    >
      <div style={{ position: "absolute", inset: 0, opacity: 0.13, backgroundImage: `radial-gradient(${p.accent} 0.7px, transparent .7px)`, backgroundSize: "10px 10px" }} />
      <header style={{ position: "relative", height: 278, padding: "73px 101px 0", display: "flex", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontFamily: SANS, fontSize: 18, fontWeight: 700, letterSpacing: ".18em", color: p.accent }}>PUZZLE MONTH</div>
          <div style={{ marginTop: 13, fontFamily: SANS, fontSize: 48, fontWeight: 800, letterSpacing: "-.05em", lineHeight: 1 }}>{month} <span style={{ color: p.accent }}>{doc.year}</span></div>
          <div style={{ marginTop: 13, fontSize: 16, letterSpacing: ".12em", color: p.soft }}>{doc.theme || "我的本月书影音拼图"}</div>
        </div>
        <div style={{ paddingTop: 5, textAlign: "right", fontFamily: SANS, color: p.soft, fontSize: 11, lineHeight: 1.8, letterSpacing: ".16em" }}>
          BOOKS · FILMS · MUSIC<br />
          {String(total).padStart(2, "0")} PIECES
        </div>
      </header>

      <svg width="1242" height="1010" viewBox="0 278 1242 1050" role="img" aria-label="作品封面实体拼图">
        <defs>
          <filter id="puzzle-board-shadow" x="-6%" y="-8%" width="112%" height="120%">
            <feDropShadow dx="0" dy="13" stdDeviation="10" floodColor="#20231f" floodOpacity=".25" />
          </filter>
          {/* 拼图块的浮起投影：轻一点，只留一点悬浮感 */}
          <filter id="puzzle-piece-lift" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="1" stdDeviation="0.8" floodColor="#3a403a" floodOpacity=".10" />
          </filter>
          {/* 散落拼片的悬浮投影：更明显，突出「散在桌面上」的层次 */}
          <filter id="puzzle-scatter-shadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="7" stdDeviation="6" floodColor="#2b302b" floodOpacity=".22" />
          </filter>
          {/* 倒角柔化，避免生硬的描边感 */}
          <filter id="puzzle-bevel-soft" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="2" />
          </filter>
          <linearGradient id="puzzle-gloss" x1="0" y1="0" x2="0.7" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity=".42" />
            <stop offset="0.42" stopColor="#ffffff" stopOpacity=".08" />
            <stop offset="0.62" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="1" stopColor="#000000" stopOpacity=".10" />
          </linearGradient>
          <clipPath id="puzzle-board-clip">
            <rect x={CANVAS.x} y={CANVAS.y} width={CANVAS.width} height={CANVAS.height} />
          </clipPath>
          {paths.map((path, i) => <clipPath id={`puzzle-clip-${i}`} key={i}><path d={path} /></clipPath>)}
        </defs>

        {/* 整块拼图的悬浮底座：只在满格且非散落模式铺设；有空位时留空区域直接露出海报背景 */}
        {isFull && !scatter && (
          <>
            <rect x={CANVAS.x} y={CANVAS.y + 10} width={CANVAS.width} height={CANVAS.height} fill={p.coverBackground} filter="url(#puzzle-board-shadow)" />
            <rect x={CANVAS.x} y={CANVAS.y + 7} width={CANVAS.width} height={CANVAS.height} fill={p.accent} opacity=".16" />
            <rect x={CANVAS.x} y={CANVAS.y} width={CANVAS.width} height={CANVAS.height} fill={p.coverBackground} />
          </>
        )}

        {/* 所有拼图块与外轮廓统一裁剪到矩形画板内：最外层边缘绝对笔直；散落模式不裁剪，允许拼片自由浮动 */}
        <g clipPath={scatter ? undefined : "url(#puzzle-board-clip)"}>
          {paths.map((path, i) => {
            const entry = works[i];
            // 作品数不足时，多余格子直接隐藏，不渲染空白拼片
            if (!entry) return null;
            const row = Math.floor(i / grid.columns);
            const col = i % grid.columns;
            const x = CANVAS.x + col * cellW - pad;
            const y = CANVAS.y + row * cellH - pad;
            const w = cellW + pad * 2;
            const h = cellH + pad * 2;
            const cx = CANVAS.x + col * cellW + cellW / 2;
            const cy = CANVAS.y + row * cellH + cellH / 2;
            const t = scatter ? scatterT[i] : undefined;
            return (
              <g
                key={entry.work.id}
                transform={
                  t
                    ? `translate(${n(t.dx)} ${n(t.dy)}) rotate(${t.rot} ${n(cx)} ${n(cy)}) translate(${n(cx)} ${n(cy)}) scale(${n(t.s)}) translate(${n(-cx)} ${n(-cy)})`
                    : undefined
                }
              >
                <g filter={scatter ? "url(#puzzle-scatter-shadow)" : "url(#puzzle-piece-lift)"}>
                  <g clipPath={`url(#puzzle-clip-${i})`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <image href={entry.work.cover} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid slice" />
                    <rect x={x} y={y} width={w} height={h} fill={p.accent} opacity=".035" />
                    {/* 立体倒角：极轻的左上高光 + 右下暗面，裁在块内 */}
                    <path d={path} transform="translate(-2 -2)" fill="none" stroke="#ffffff" strokeOpacity=".38" strokeWidth="6" filter="url(#puzzle-bevel-soft)" />
                    <path d={path} transform="translate(1.6 1.6)" fill="none" stroke="#2b312b" strokeOpacity=".07" strokeWidth="5.5" filter="url(#puzzle-bevel-soft)" />
                    {/* 斜向光泽，拉开明暗层次 */}
                    <rect x={x} y={y} width={w} height={h} fill="url(#puzzle-gloss)" opacity=".10" />
                  </g>
                </g>
                {/* 块与块之间的细接缝 */}
                <path d={path} fill="none" stroke="rgba(24,27,23,.14)" strokeWidth=".7" strokeLinejoin="round" />
              </g>
            );
          })}

          {/* 接缝：浅浮雕刻线，避免整体发黑；散落模式下拼片彼此分离，不需要接缝 */}
          <g fill="none" strokeLinejoin="round" strokeLinecap="round" display={scatter ? "none" : undefined}>
            {seams.map((d, i) => <path key={`well-${i}`} d={d} transform="translate(0 1.2)" stroke="rgba(30,34,29,.13)" strokeWidth="1.9" />)}
            {seams.map((d, i) => <path key={`light-${i}`} d={d} transform="translate(0 -.8)" stroke="rgba(255,255,255,.46)" strokeWidth="1.1" />)}
            {seams.map((d, i) => <path key={`joint-${i}`} d={d} stroke="rgba(30,34,29,.12)" strokeWidth=".7" />)}
          </g>

          {/* 最外层整齐边框：仅满格且非散落模式时绘制，避免把隐藏的空位也框出来 */}
          {isFull && !scatter && (
            <>
              <rect x={CANVAS.x + 0.6} y={CANVAS.y + 0.6} width={CANVAS.width - 1.2} height={CANVAS.height - 1.2} fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="1.6" />
              <rect x={CANVAS.x + 2} y={CANVAS.y + 2} width={CANVAS.width - 4} height={CANVAS.height - 4} fill="none" stroke="rgba(26,29,25,.14)" strokeWidth=".8" />
            </>
          )}
        </g>
      </svg>

      <footer style={{ position: "absolute", left: 101, right: 101, bottom: 69, borderTop: `1px solid ${p.divider}`, paddingTop: 25, display: "grid", gridTemplateColumns: "1.45fr 1fr", gap: 28 }}>
        <div>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 18, letterSpacing: ".13em" }}>{String(total).padStart(2, "0")} PIECES COLLECTED</div>
          <div style={{ marginTop: 9, fontSize: 14, letterSpacing: ".09em", color: p.soft }}>{doc.summary || "把喜欢的东西，一片一片拼成这个月。"}</div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", fontFamily: SANS, textAlign: "right" }}>
          {[["BOOKS", doc.books.length], ["FILMS", doc.films.length], ["MUSIC", doc.music.length]].map(([label, value]) => <div key={String(label)}><div style={{ fontSize: 25, fontWeight: 700, lineHeight: 1 }}>{String(value).padStart(2, "0")}</div><div style={{ marginTop: 7, fontSize: 8, letterSpacing: ".12em", color: p.soft }}>{label}</div></div>)}
        </div>
      </footer>
    </div>
  );
}
