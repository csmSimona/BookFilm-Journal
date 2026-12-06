/**
 * 星级评分：10 分制转 5 星制显示（支持半星）。
 * 无评分（null/undefined）时不渲染任何内容。金色星星参考手写笔记样式。
 */
import { HAND } from "./pages/shared";

const GOLD = "#E8A93C";

export function StarRating({ rating, size = 14 }: { rating: number | null | undefined; size?: number }) {
  if (rating == null || !Number.isFinite(rating) || rating < 1 || rating > 10) return null;
  const value = rating / 2; // 5 星制
  const stars = [1, 2, 3, 4, 5].map((i) => {
    if (value >= i) return "full";
    if (value >= i - 0.5) return "half";
    return "empty";
  });
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <span style={{ display: "inline-flex", gap: 3 }}>
        {stars.map((kind, i) => (
          <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden>
            {STAR_PATHS[kind](GOLD)}
          </svg>
        ))}
      </span>
      <span
        style={{
          fontSize: 13,
          letterSpacing: ".08em",
          color: "#3D4446",
          fontFamily: HAND,
        }}
      >
        {rating}
      </span>
    </span>
  );
}

/** 满星 / 半星（左半上色）/ 空星三种路径 */
const STAR_PATHS = {
  full: (fill: string) => (
    <path
      d="M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.45L12 17.45 6.2 20.5l1.1-6.45L2.6 9.45l6.5-.95z"
      fill={fill}
    />
  ),
  half: (fill: string) => (
    <>
      <path
        d="M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.45L12 17.45 6.2 20.5l1.1-6.45L2.6 9.45l6.5-.95z"
        fill="none"
        stroke={fill}
        strokeWidth="1.6"
      />
      <path d="M12 2.6v14.85L6.2 20.5l1.1-6.45L2.6 9.45l6.5-.95z" fill={fill} />
    </>
  ),
  empty: (fill: string) => (
    <path
      d="M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.45L12 17.45 6.2 20.5l1.1-6.45L2.6 9.45l6.5-.95z"
      fill="none"
      stroke={fill}
      strokeWidth="1.6"
    />
  ),
};
