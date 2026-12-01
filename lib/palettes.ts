import type { Palette, PaletteId } from "./types";

export const PALETTES: Record<PaletteId, Palette> = {
  ivory: {
    id: "ivory",
    name: "暖白",
    latinName: "IVORY",
    bg: "#F4F1EA",
    ink: "#25221D",
    soft: "#8C8577",
    line: "#D8D1C2",
    accent: "#8A6544",
    surface: "#FBFAF5",
  },
  sage: {
    id: "sage",
    name: "灰绿",
    latinName: "SAGE",
    bg: "#E9ECE2",
    ink: "#252A24",
    soft: "#7C8479",
    line: "#C9D0C2",
    accent: "#5C6D58",
    surface: "#F2F4EC",
  },
  ink: {
    id: "ink",
    name: "墨夜",
    latinName: "INK",
    bg: "#1C1B19",
    ink: "#F1ECE0",
    soft: "#A39B8B",
    line: "#3B3833",
    accent: "#C2A67F",
    surface: "#242220",
  },
  sand: {
    id: "sand",
    name: "暖沙",
    latinName: "SAND",
    bg: "#F3EDE1",
    ink: "#2E2820",
    soft: "#8E8270",
    line: "#DCCEBB",
    accent: "#A9744A",
    surface: "#FAF6EC",
  },
  mist: {
    id: "mist",
    name: "雾蓝",
    latinName: "MIST",
    bg: "#E7EDF0",
    ink: "#1F2A31",
    soft: "#75838D",
    line: "#C4D1D8",
    accent: "#44677A",
    surface: "#F1F6F8",
  },
  forest: {
    id: "forest",
    name: "森绿",
    latinName: "FOREST",
    bg: "#1E2521",
    ink: "#EDE8DC",
    soft: "#98A395",
    line: "#38413B",
    accent: "#B9C4A8",
    surface: "#252D28",
  },
};

export const PALETTE_LIST = Object.values(PALETTES);

export const TEMPLATE_META = {
  edition: {
    name: "MONTHLY EDITION",
    cn: "月度杂志",
    hint: "独立杂志封面 · 主推模板",
    layouts: [
      { id: "a", label: "单封拼图" },
      { id: "c", label: "双封拼图" },
      { id: "d", label: "三封拼图" },
      { id: "b", label: "等分栅格" },
    ],
  },
  collection: {
    name: "THE COLLECTION",
    cn: "收藏集",
    hint: "错落档案 · 封面为主",
    layouts: [
      { id: "a", label: "错落排列" },
      { id: "b", label: "对齐排列" },
    ],
  },
  notes: {
    name: "MONTHLY NOTES",
    cn: "月度手记",
    hint: "文字优先 · 留白节奏",
    layouts: [
      { id: "a", label: "标准行距" },
      { id: "b", label: "紧凑排版" },
    ],
  },
} as const;
