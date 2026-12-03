/**
 * 封面主色提取与主题推荐。
 * 提取结果只用于「推荐」展示，绝不自动覆盖用户已选择的主题。
 */

import { THEME_LIST } from "./theme";
import type { PaletteId, PosterTheme, ThemeColors } from "./types";

export interface CoverColorInfo {
  /** 封面主色（hex），供推荐区色点展示。 */
  dominant: string;
  /** 主色相（0-360）；灰阶封面为 null。 */
  hue: number | null;
  /** 主色饱和度（0-1）。 */
  sat: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const v = hex.replace("#", "");
  return [
    parseInt(v.slice(0, 2), 16),
    parseInt(v.slice(2, 4), 16),
    parseInt(v.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = ((gn - bn) / d) % 6;
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  h = Math.round(h * 60);
  if (h < 0) h += 360;
  return { h, s, l };
}

/** 线性混色：t=0 返回 a，t=1 返回 b。 */
export function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

/** 相对亮度（0-1）；>0.5 视为浅色。 */
export function luminanceOf(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

/** 浅色判定。 */
export function isLightHex(hex: string): boolean {
  return luminanceOf(hex) > 0.5;
}

/**
 * 从单张图片读像素并计算主色；图片加载失败或画布被跨域污染时返回 null。
 */
async function tryExtract(src: string): Promise<CoverColorInfo | null> {
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("cover load failed"));
      img.src = src;
    });
    const size = 40;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    const bins = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
    let grayW = 0;
    let gray = [0, 0, 0];
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const { h, s, l } = rgbToHsl(r, g, b);
      // 过暗 / 过亮的像素降权（边缘、留白会污染主色）
      const lv = l < 0.12 || l > 0.92 ? 0.25 : 1;
      if (s < 0.14) {
        grayW += lv;
        gray = [gray[0] + r * lv, gray[1] + g * lv, gray[2] + b * lv];
        continue;
      }
      const bin = Math.min(11, Math.floor(h / 30));
      const w = s * lv;
      bins[bin].w += w;
      bins[bin].r += r * w;
      bins[bin].g += g * w;
      bins[bin].b += b * w;
    }

    const colorW = bins.reduce((sum, bin) => sum + bin.w, 0);
    if (colorW > 0 && colorW >= grayW * 0.6) {
      let best = 0;
      for (let i = 1; i < 12; i++) if (bins[i].w > bins[best].w) best = i;
      const bin = bins[best];
      return {
        dominant: rgbToHex(bin.r / bin.w, bin.g / bin.w, bin.b / bin.w),
        hue: best * 30 + 15,
        sat: Math.min(1, 0.35 + bin.w / (size * size) * 2),
      };
    }
    if (grayW > 0) {
      return {
        dominant: rgbToHex(gray[0] / grayW, gray[1] / grayW, gray[2] / grayW),
        hue: null,
        sat: 0,
      };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * 从封面图片提取主色。
 * 外链封面通常不允许跨域读取像素，直连失败时会改走同源代理
 * /api/cover-proxy 再试一次；全部失败返回 null（推荐区隐藏并提示）。
 */
export async function extractCoverColors(src: string): Promise<CoverColorInfo | null> {
  if (typeof window === "undefined" || !src) return null;
  const candidates = [src];
  if (/^https?:\/\//i.test(src) && !src.startsWith(window.location.origin)) {
    candidates.push(`/api/cover-proxy?url=${encodeURIComponent(src)}`);
  }
  for (const url of candidates) {
    const info = await tryExtract(url);
    if (info) return info;
  }
  return null;
}

/**
 * 聚合多张封面的主色（月度场景）：对各封面主色做 RGB 均值，
 * 再转 HSL；均值饱和度过低时视为灰阶（hue = null）。
 */
export function mergeCoverInfos(infos: CoverColorInfo[]): CoverColorInfo | null {
  if (!infos.length) return null;
  const n = infos.length;
  const [r, g, b] = infos.reduce<[number, number, number]>(
    (acc, info) => {
      const [ir, ig, ib] = hexToRgb(info.dominant);
      return [acc[0] + ir / n, acc[1] + ig / n, acc[2] + ib / n];
    },
    [0, 0, 0],
  );
  const { h, s } = rgbToHsl(r, g, b);
  return {
    dominant: rgbToHex(r, g, b),
    hue: s < 0.14 ? null : h,
    sat: s,
  };
}

/**
 * 依据封面主色推荐协调主题：
 * 彩色封面 → 主题强调色与主色同族（≤30°）满分、邻近（≤60°）次之；
 * 灰阶封面 → 优先低饱和 / 中性主题。返回前 count 套主题 id。
 */
export function recommendThemes(info: CoverColorInfo, count = 3): PaletteId[] {
  const scored = THEME_LIST.map((theme) => {
    const { h, s } = rgbToHsl(...hexToRgb(theme.colors.accent));
    let score: number;
    if (info.hue === null) {
      score = 1 - s;
    } else {
      const raw = Math.abs(h - info.hue);
      const d = Math.min(raw, 360 - raw);
      score =
        (d <= 30 ? 1 : d <= 60 ? 0.7 : d <= 120 ? 0.25 : 0.05) -
        Math.abs(s - Math.max(info.sat, 0.3)) * 0.15;
    }
    return { id: theme.id, score };
  });
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((t) => t.id);
}

function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * Math.min(1, Math.max(0, s));
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

/**
 * 依据封面主色生成整套配色（10 token），浅衬 / 深衬两套。
 * id 由 coverKey 派生，同一封面重复提取时稳定覆盖，不产生冗余配色。
 * 灰阶封面（hue = null）生成同构灰阶配色。
 */
export function buildCoverThemes(info: CoverColorInfo, coverKey: string): PosterTheme[] {
  const h = info.hue ?? 30;
  const s = info.hue === null ? 0 : Math.max(0.16, Math.min(0.62, info.sat));
  const light: ThemeColors = {
    background: hslToHex(h, s * 0.38, 0.9),
    surface: hslToHex(h, s * 0.26, 0.955),
    textPrimary: hslToHex(h, s * 0.62, 0.2),
    textSecondary: hslToHex(h, s * 0.34, 0.38),
    accent: hslToHex(h, Math.max(0.32, s), 0.44),
    accentSecondary: hslToHex(h, s * 0.4, 0.68),
    divider: hslToHex(h, s * 0.24, 0.78),
    muted: hslToHex(h, s * 0.2, 0.55),
    coverBackground: hslToHex(h, s * 0.3, 0.86),
    decorative: hslToHex(h, Math.max(0.28, s * 0.9), 0.36),
  };
  const dark: ThemeColors = {
    background: hslToHex(h, s * 0.38, 0.15),
    surface: hslToHex(h, s * 0.32, 0.2),
    textPrimary: hslToHex(h, s * 0.26, 0.92),
    textSecondary: hslToHex(h, s * 0.2, 0.66),
    accent: hslToHex(h, Math.max(0.28, s * 0.9), 0.68),
    accentSecondary: hslToHex(h, s * 0.3, 0.5),
    divider: hslToHex(h, s * 0.22, 0.3),
    muted: hslToHex(h, s * 0.14, 0.55),
    coverBackground: hslToHex(h, s * 0.26, 0.24),
    decorative: hslToHex(h, Math.max(0.24, s * 0.8), 0.55),
  };
  return [
    {
      id: `cover-${coverKey}-l`,
      name: "主色浅衬",
      latinName: "AUTO LIGHT",
      description: "由封面主色自动生成的浅色配色",
      series: "custom",
      colors: light,
    },
    {
      id: `cover-${coverKey}-d`,
      name: "主色深衬",
      latinName: "AUTO DARK",
      description: "由封面主色自动生成的深色配色",
      series: "custom",
      colors: dark,
    },
  ];
}
